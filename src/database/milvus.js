const { MilvusClient, DataType } = require('@zilliz/milvus2-sdk-node');

const milvusClient = new MilvusClient({
    address: process.env.MILVUS_URL,
    username: 'root',
    password: 'Milvus',
    timeout: 1000 // ms
});

module.exports = {
    milvusClient: milvusClient
};