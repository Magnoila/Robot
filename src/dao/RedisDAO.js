const { redisClient } = require("../database/redis.js");

const expireTime = parseInt(process.env.REDIS_EXPIRE_SECONDS);
const RedisDAO = {
    async set(key, value) {
        const serialization = JSON.stringify(value);
        redisClient.set(key, serialization, {
            EX: expireTime
        });
    },

    async get(key) {
        const raw = await redisClient.get(key);
        if (raw) {
            redisClient.expire(key, expireTime);
        }
        const deserialization = raw ? JSON.parse(raw) : null;
        return deserialization;
    },


    async append(key, value) {
        const chatHistoryList = await this.get(key);
        if (!chatHistoryList) {
            return;
        }
        chatHistoryList.push(value);
        this.set(key, chatHistoryList);
    }
}

module.exports = {
    RedisDAO
};