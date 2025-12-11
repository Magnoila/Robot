const mysql = require('mysql2');
const { Sequelize } = require('sequelize');
const { devConfig, prodConfig } = require('../config/db_config.js');


const config = process.env.prod ? prodConfig : devConfig; 
const sequelize = new Sequelize(...Object.values(config));

/**
 * 关闭 Sequelize 连接池
 */
async function closeSequelizeConnection() {
    try {
    await sequelize.close();
    console.log('✅ Sequelize 连接池已关闭（MySQL 连接全部释放）');
    } catch (err) {
    console.error('❌ Sequelize 关闭失败：', err);
    // 强制退出（可选）
    process.exit(1);
    }
}

module.exports = {
    sequelize,
    closeSequelizeConnection
};