const { Document } = require("@langchain/core/documents");
const { MilvusCore } = require("../dao/MilvusCore.js");
const { EmbeddingModel } = require("./embedding.js");
const { KnowledgeDocDAO, knowledgeDocDAO } = require("../dao/KnowledgeDocDAO.js");
const retriever = {
  invoke: async (query) => {
    const queryInfo = {};
    const queryEmbedding = await EmbeddingModel.embedQuery(query);
    queryInfo.queryEmbedding = queryEmbedding;
    const res = await MilvusCore.searchSimilarDocs(queryInfo);
    // const res = await VectorStore.search(queryEmbedding, "test_collection");
    let documents = "";
    const uniqueSet = new Set();
    const refs = [];
    res.forEach((item, i) => {
      knowledgeDocDAO.addHitCount(item["doc_id"]);
      documents += `${i + 1}.`;
      documents += item['chunk_content'];
      documents += '\n';
      if (!uniqueSet.has(item["doc_id"])) {
        uniqueSet.add(
          item["doc_id"], 
        );
        refs.push({
          docId: item["doc_id"],
          title: item["doc_title"]
        })
      }
    });

    

    console.log(uniqueSet);
    return {
      docs: [
      new Document({
        pageContent: documents,
        ref: [...uniqueSet]
        // metadata: { source: "x.txt" },
      }),
    ], 
      refs};
  },
};


module.exports = {
    retriever
};