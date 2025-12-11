const { ChatDAO } = require('../dao/ChatDAO.js');
const { ChatContentDAO } = require('../dao/ChatContentDAO');
const { RedisDAO } = require('../dao/RedisDAO.js');
const { ragGraph } = require('../rag/RagGraph.js');
const { RAGManager } = require('../rag/RagManager.js');
const { KnowledgeDocService } = require('./KnowledgeDocService.js');
const { QueryStatsService } = require('./QueryStatsService.js');
const {
  BaseMessage,
  HumanMessage,
  AIMessage,
  SystemMessage,
} = require("@langchain/core/messages");
const crypto = require('crypto');
const { Chat } = require('../models/chat.js');
const { QueryStatsDAO } = require('../dao/QueryStatsDAO.js');
const { MilvusService } = require('./MilvusService.js');
const { minio } = require('../database/minio.js');
const minioPrefix = process.env.MINIOPREFIX

const ChatService = {
    // 转换为前端可以解析的格式
    convertChatOpenAI2OpenAI(chatOpenAIResponse, modelName = "qwen-plus") {
        const kwargs = chatOpenAIResponse?.kwargs || {};
        return {
            id: kwargs.id || "",
            object: "chat.completion.chunk",
            created: Math.floor(Date.now() / 1000),
            model: modelName,
            system_fingerprint: null,
            usage: null,
            choices: [
                {
                    delta: {
                        content: chatOpenAIResponse.content || ""
                    },
                    finish_reason: null,
                    index: 0,
                    logprobs: null
                }
            ]
        }
    },

    async getHistoryChat(chatId) {
        const redisCache = await RedisDAO.get(chatId);
        if (redisCache) {
            return redisCache;
        }

        const raw = await ChatContentDAO.getChatContentByChatId(chatId);
        const chatContentList = [];
        raw.forEach((item) => {
            chatContentList.push({
                role: item.role,
                content: item.content
            })
        })

        if (raw) {
            RedisDAO.set(chatId, chatContentList);
            return chatContentList;
        }

        return null;
    },

    async makeChunk(req, res, picPath) {
        const chatId = req.body.chatId;
        const prompt = req.body.query;

        const historyChat = await this.getHistoryChat(chatId);
        const state = await RAGManager.rag({
            question: new HumanMessage({
                content: prompt,
            }),
            turns: historyChat ? historyChat : [],
        });

        const stream = state.response;
        let answer = "";
        for await (const rawChunk of stream) {
            const chunk = this.convertChatOpenAI2OpenAI(rawChunk);
            chunk.type = "chunk";
            chunk.id = chatId;
            if (chunk.choices && chunk.choices.length > 0) {
                const content = chunk?.choices[0]?.delta?.content || "";
                if (content === "") continue;
                answer += content;
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (chunk.usage) {
                console.log("\n--- 请求用量 ---");
                console.log(`输入 Tokens: ${chunk.usage.prompt_tokens}`);
                console.log(`输出 Tokens: ${chunk.usage.completion_tokens}`);
                console.log(`总计 Tokens: ${chunk.usage.total_tokens}`);
            }
        }
        res.write(`data: [CHUNK DONE]\n\n`);

        return {
            state,
            answer
        }
    },

    async makeTitle(req, res) {
        const chatId = req.body.chatId || crypto.randomUUID();
        const query = req.body.query;

        req.body.chatId = chatId;
        const stream = await RAGManager.makeTitle(query);
        let title = "";
        for await (const chunk of stream) {
            if (chunk.choices && chunk.choices.length > 0) {
                const content = chunk.choices[0]?.delta?.content || "";
                if (content === "") continue;
                title += content;
                chunk.type = "title";
                chunk.id = chatId;
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (chunk.usage) {
                // 请求结束，打印Token用量。
                console.log("\n--- 请求用量 ---");
                console.log(`输入 Tokens: ${chunk.usage.prompt_tokens}`);
                console.log(`输出 Tokens: ${chunk.usage.completion_tokens}`);
                console.log(`总计 Tokens: ${chunk.usage.total_tokens}`);
            }
        }
        res.write(`data: [TITLE DONE]\n\n`);

        return {
            chatId: chatId,
            userId: "test",
            chatTitle: title,
            status: "active"
        }
    },

    async chat(req, res) {
        const pic = req.file;
        const picPath = pic.filename + '.' + pic.originalname.split('.')[1];
        await minio.uploadFile(pic.path, 'robot', picPath, pic.mimetype);
        picPath += minioPrefix;
        if (!req.body.chatId) {
            const chat = await this.makeTitle(req, res);
            this.createChat(chat);
        }
        const chatId = req.body.chatId;
        const {state, answer} = await this.makeChunk(req, res, picPath);

        this.createChatContent({
            chatId: chatId,
            userId: "test",
            role: "user",
            content: state.refinedQuery,
            messageStatus: "success"
        }, state);

        this.createChatContent({
            chatId: chatId,
            userId: "test",
            role: "llm",
            content: answer,
            messageStatus: "success"        
        }, state);

        await this.makeRef(req, res, state);
    },

    async makeRef(req, res, state) {
        const refs = state.refs;
        const data = this.convertChatOpenAI2OpenAI({
            content: refs
        });
        data.type = "ref"
        res.write(`data: ${JSON.stringify(data)}\n\n`);
        res.write(`data: [REF DONE]\n\n`);
    },

    async createChatContent(chatContent, state) {
        const chatId = chatContent["chatId"];
        const queryUUID = crypto.randomUUID();
        const queryOrder = await ChatContentDAO.getLastOrder(chatId) + 1;
        chatContent["chatContentId"] = queryUUID;
        chatContent['messageOrder'] = queryOrder; 
        ChatContentDAO.create(chatContent);
        if (chatContent["role"] === 'user') {
            const results = await MilvusService.getSimilarQueryId(chatContent["content"]);
            let hit = state.retrievedDocs.length > 0 ? 0 : 1;
            let hitParent = state.retrievedDocs.length > 0 ? null : queryUUID;
            let count = 1;
            let countParent = queryUUID;
            if (results.length) {
                let parent = results[0]['chat_content_id'];
                parent = await QueryStatsService.getParent(parent);
                if (hit) {
                    hitParent = parent;
                    hit = 0;
                    await QueryStatsService.addHit(parent);
                }
                countParent = parent;
                count = 0;
                await QueryStatsService.addCount(parent);
            }
            QueryStatsService.create(queryUUID, hit, hitParent, count, countParent);
            MilvusService.insertQuery({
                "content": chatContent["content"],
                "chat_content_id": queryUUID,
            });
        }
        RedisDAO.append(chatId, {
            role: chatContent["chatId"],
            content: chatContent["content"] 
        });
    },

    async createChat(chat) {
        ChatDAO.create(chat);
    },

    async getChatList() {
        return await ChatDAO.getChatList();
    },

    async getChatContentList(chatId) {
        return await ChatContentDAO.getChatContentByChatId(chatId);
    },

    async getTop5Docs() {
        const docList = await KnowledgeDocService.getTop5Docs();
        const res = [];
        docList.forEach((item, i) => {
            res.push({
                id: i + 1,
                name: item.title,
                count: item.hitTime
            })
        })
        return res;
    },

    async test(query) {
        const res = await MilvusService.getSimilarQueryId(query);
        console.log(res);
        return res;
    },

    async getZeroHitQuestion() {
        const zeroHit = await QueryStatsService.getZeroHit();
        const zeroHitQuestions = await ChatContentDAO.getZeroHitQuery(zeroHit.map(item => item["chatContentId"]));
        const questionList = [];
        zeroHitQuestions.forEach((question, i) => {
            questionList.push({
                id: i + 1,
                question: question["content"],
                count: zeroHit[i]["hit"],
                time: question["created_at"]
            });
        });
        return questionList;
    },

    async getTop10Question() {
        const countList =  await QueryStatsService.getCount();
        const countQuestions = await ChatContentDAO.getTop10CountQuery(countList.map(item => item["chatContentId"]));
        const questionList = [];
        countQuestions.forEach((question, i) => {
            questionList.push({
                id: i + 1,
                question: question["content"],
                count: countList[i]["count"],
            });
        });
        return questionList;
    },

    async getAllQuery() {
        const queryList = await ChatContentDAO.getAllQuery();
        return queryList; 
    }
};

module.exports = {
    ChatService
};