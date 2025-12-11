/**
 * Sequelize 实例初始化 + 模型自动加载 + 关联关系定义
 */
// const fs = require('fs');
// const path = require('path');
// const { sequelize } = require('./src/database/db.js');

// // 自动加载所有模型文件（排除 index.js）
// fs.readdirSync(__dirname)
//   .filter(file => {
//     return (
//       file.indexOf('.') !== 0 &&
//       file !== path.basename(__filename) &&
//       file.slice(-3) === '.js' &&
//       file.indexOf('.test.js') === -1
//     );
//   })
//   .forEach(file => {
//     const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
//     db[model.name] = model;
//   });

// // 建立模型关联关系
// Object.keys(db).forEach(modelName => {
//   if (db[modelName].associate) {
//     db[modelName].associate(db);
//   }
// });

// db.sequelize = sequelize;
// db.Sequelize = Sequelize;

// module.exports = { 
//     db: this.db 
// };