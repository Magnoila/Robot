const { createClient } = require("redis");
const redisClient = createClient();

const connect = async function() {
    await redisClient.connect();
}

connect();

module.exports = {
    redisClient
}
