/**
 * 数据库连接配置
 * 适配 Sequelize 连接参数
 */

devConfig = {
    database: 'robot', // 数据库名
    username: 'root',
    password: '123456', // 替换为你的数据库密码
    options: {
      host: '127.0.0.1',
      port: 3306, 
      dialect: 'mysql',
      dialectOptions: {
        charset: 'utf8mb4',
        dateStrings: true,
        typeCast: true
      },
      define: {
        underscored: true, // 将所有字段名转换为小驼峰
        underscoredAll: true, // 包括关联相关的字段
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
      },
      timezone: '+08:00', // 时区配置（中国标准时间）
      logging: console.log // 开发环境打印 SQL 日志
    }
};


prodConfig = {
    database: process.env.DB_NAME || "robot",
    username: process.env.DB_USERNAME || "root",
    password: process.env.DB_PASSWORD || "Sunumbrella@2025",
    options: {
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      dialectOptions: {
        charset: 'utf8mb4',
        dateStrings: true,
        typeCast: true
      },
      timezone: '+08:00',
      logging: false, // 生产环境关闭 SQL 日志
      pool: {
        max: 10, // 连接池最大连接数
        min: 0,
        acquire: 30000,
        idle: 10000
      },
      define: {
        underscored: true, // 将所有字段名转换为小驼峰
        underscoredAll: true, // 包括关联相关的字段
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
      }
    }
};

module.exports = {
    devConfig: devConfig,
    prodConfig: prodConfig
};
