
const express = require('express');
const multer = require('multer');
const { Result } = require('../../result/result.js');
const path = require('path');
const upload = multer({dest: path.join(__dirname, "../", "../", "pictures")});
const { ChatService } = require('../../service/ChatService.js'); 
const crypto = require('crypto');

const RobotRouter = express.Router();
// const { StreamReturn } = require('./StreamReturn.js');

RobotRouter.get('/chatList', async (req, res) => {
    const data = await ChatService.getChatList();
    res.send(new Result().success("Successfully Get the ChatList", data));
});

RobotRouter.get('/getContent', async (req, res) => {
    const data = await ChatService.getChatContentList(req.query['chatId']);
    res.send(new Result().success("Successfully Get the ChatContent", data));
});

RobotRouter.get('/topDocs', async (req, res) => {
    const data = await ChatService.getTop5Docs();
    res.send(new Result().success("Successfully Get the top5 Docs", data));
});

RobotRouter.get('/topQuestions', async (req, res) => {
    const data = await ChatService.getTop10Question();
    res.send(new Result().success("Successfully Get the top10 Questions", data));
});

RobotRouter.get('/zeroHit', async (req, res) => {
    const data = await ChatService.getZeroHitQuestion();
    res.send(new Result().success("Successfully Get the zeroHit Queries", data));
});


RobotRouter.post('/chat', upload.single("file"), async (req, res) => {
    // 1. 配置SSE响应头（流式返回必须）
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let isAborted = false; // 标记前端是否断开连接

    // let picData = "";
    // if (req.file) {
    //     picInfo = ChatService.getPicInfo(req.file);
    // }
    if (!req.body.query) {
        res.send('请输入提问内容'); 
    }

    // 监听前端断开连接，终止生成器遍历
    res.on('close', () => {
        isAborted = true;
        console.log('前端断开连接，终止流式响应');
        res.end();
    });

    try {
        await ChatService.chat(req, res);
    // try {
    //     let chatId = req.body.chatId;
    //     if (!chatId) {
    //         chatId = crypto.randomUUID();
    //         // res.write(`data: ${JSON.stringify({ content: chatId })}\n\n`);
    //         // res.write(`data: [DONE]\n\n`);
    //         const titleGenerator = ChatService.makeTitle(chatId, req.body.query, req.file);
    //         for await (const chunk of titleGenerator) {
    //             chunk['id'] = chatId;
    //             res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    //         }
    //         res.write(`data: [TITLE DONE]\n\n`);
    //     }
    //     // 2. 调用Service的异步生成器方法
    //     const streamGenerator = ChatService.chat(chatId, req.body.query, req.file);

    //     // 3. 遍历异步生成器，逐段推送数据给前端
    //     for await (const chunk of streamGenerator) {
    //         // 如果前端断开，立即终止循环
    //         if (isAborted) break;
    //         // 按SSE格式推送数据
    //         chunk['id'] = chatId;
    //         res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    //     }

    //     if (!isAborted) {
    //         res.write(`data: [CHUNK DONE]\n\n`);
    //     }
        
        // 4. 流式结束标记
    } catch (error) {
        // 捕获Service层抛出的错误（如空prompt）
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    } finally {
        // 最终结束响应
        res.end();
    }
});

module.exports = {
    RobotRouter
}
