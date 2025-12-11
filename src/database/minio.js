const Minio = require('minio');
const path = require('path');
let minioClient;
const contentType = new Map([
    ['txt', 'text/plain'],
    ['png', 'image/png'],
    ['jpg', 'image/jpeg'],
    ['pdf', 'application/pdf']
]);
const connect = function () {
    minioClient = new Minio.Client({
        endPoint: process.env.HOST,
        port: process.env.PORT,
        useSSL: false,
        accessKey: process.env.ACCESSKEY,
        secretKey: process.env.SECRETKEY
    });
}

connect();

const minio = {
    async uploadFile(source, bucket, destination, type) {
        const metaData = {
            'Content-Type': type
        }
        await minioClient.fPutObject(bucket, destination, source, metaData);
    }
}


module.exports = {
    minio
}