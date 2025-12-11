const { ChatConversationalAgentOutputParser } = require('@langchain/classic/agents');
const { MilvusCore } = require('../dao/MilvusCore.js');
const { RAGManager } = require('../rag/RagManager.js');

const MilvusService = {
    async useDatabase(database) {
        return await MilvusCore.useDatabase(database);
    },

    async insertKnowledgeDoc(doc) {
        const textWithEmbedding = await RAGManager.text2Vector(doc.content);
        const data = [];
        textWithEmbedding.forEach((item, i) => {
            data.push({
                doc_id: doc.docId,
                chunk_id: JSON.stringify(i),
                doc_embedding: item[1],
                doc_business: doc.business,
                doc_scene: doc.scene,
                doc_title: doc.title,
                doc_status: doc.status,
                chunk_content: item[0],
                created_at: Date.now()
            });
        });
        return await MilvusCore.insertKnowledgeDocVector(data);
    },

    async deleteKnowledgeDoc(docId) {
        return await MilvusCore.deleteKnowledgeDocVecotr(docId);
    },

    async updateKnowledgeDoc(doc) {
        const delRes = await this.deleteKnowledgeDoc(doc['docId']);
        const insertRes = await this.insertKnowledgeDoc(doc);
        return insertRes;
    },


    async insertQuery(queryInfo) {
        const queryEmbedding = await RAGManager.query2Vector(queryInfo["content"]);
        const res = await MilvusCore.insertUserQueryVector({
            chat_content_id: queryInfo['chat_content_id'],
            query_embedding: queryEmbedding,
            // hit_doc_ids: data['hit_doc_ids'],
            // hit_doc_count: data['hit_doc_count'],
            user_id: "test",
            created_at: Date.now() / 1000, // 转毫秒时间戳
        });
        return res;
    },


    async getSimilarQueryId(query) {
        const queryEmbedding = await RAGManager.query2Vector(query);
        const res = await MilvusCore.searchSimilarQuery(queryEmbedding);
        return res.results;
    }
}

module.exports = {
    MilvusService
};