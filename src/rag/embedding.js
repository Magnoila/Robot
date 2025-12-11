const { AlibabaTongyiEmbeddings } = require("@langchain/community/embeddings/alibaba_tongyi");
const model = new AlibabaTongyiEmbeddings({ 
    apiKey: process.env.DASHSCOPE_API_KEY,
    modelName: "text-embedding-v4",
  });

const EmbeddingModel = {
    async embedDocuments(documents) {
        try {
            const res = [];
            for (let i = 0; i < documents.length; i += 10) {
                let j = Math.min(i + 10, documents.length);
                let embeddings = await model.embedDocuments(documents.slice(i, j));
                embeddings.forEach((embedding, index) => {
                    res.push([documents[index], embedding]);
                });
            }
            return res;
        } catch (error) {
            console.log(error);
        }
    },
    
    async embedQuery(query) {
        const res = await model.embedQuery(query);
        return res;
    }
};

module.exports = {
    EmbeddingModel: EmbeddingModel
};
