const { sequelize } = require('../database/db.js');
const { milvusClient } = require('../database/milvus.js');
const { redisClient } = require('../database/redis.js');
class ConnectionManager {
  constructor() {
    this.sequelize = sequelize;
    this.milvusClient = milvusClient;
    this.redisClient = redisClient;
    this.isClosing = false;
    
    // 注册信号处理器
    this.setupSignalHandlers();
  }

  setupSignalHandlers() {
    // 处理各种退出信号
    const signals = ['SIGINT', 'SIGTERM', 'SIGUSR2'];
    
    signals.forEach(signal => {
      process.once(signal, async () => {
        console.log(`\nReceived ${signal}. Closing connections...`);
        await this.closeConnections();
        process.exit(0);
      });
    });

    // 处理未捕获的异常
    process.on('uncaughtException', async (error) => {
      console.error('Uncaught Exception:', error);
      await this.closeConnections();
      process.exit(1);
    });

    // 处理未处理的 Promise 拒绝
    process.on('unhandledRejection', async (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);
      await this.closeConnections();
      process.exit(1);
    });

    // 监听 nodemon 重启信号（SIGUSR2）
    process.on('SIGUSR2', async () => {
      console.log('\nReceived SIGUSR2 (nodemon restart). Closing connections...');
      await this.closeConnections();
      process.kill(process.pid, 'SIGUSR2');
    });
  }

  async closeConnections() {
    if (this.isClosing) return;
    
    this.isClosing = true;
    
    console.log('Starting to close connections...');
    
    try {
      // 关闭 Sequelize 连接
      if (this.sequelize) {
        console.log('Closing Sequelize connection...');
        const res = await this.sequelize.close();
        console.log(`Sequelize connection closed. information: ${res}`);
      }
    } catch (error) {
      console.error('Error closing Sequelize:', error.message);
    }

    try {
      // 关闭 Milvus 连接
      if (this.milvusClient) {
        console.log('Closing Milvus connection...');
        const res = await this.milvusClient.closeConnection();
        console.log(`Milvus connection closed. information: ${res}`);
      }
    } catch (error) {
      console.error('Error closing Milvus:', error.message);
    }

    try {
      if (this.redisClient) {
        console.log('Closing redisClient connection');
        const res = await this.redisClient.quit();
        console.log(`Redis Connection closed. information: ${res}`);
      } 
    } catch (error) {
        console.error('Error closing Redis:', error.message);
    }
    console.log('All connections closed.');
  }
};

module.exports = {
    ConnectionManager
}