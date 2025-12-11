// /**
//  * 文档操作日志表模型（t_knowledge_operate_log）- 审计用
//  */
// module.exports = (sequelize, DataTypes) => {
//   const KnowledgeOperateLog = sequelize.define(
//     'KnowledgeOperateLog',
//     {
//       id: {
//         type: DataTypes.BIGINT,
//         primaryKey: true,
//         autoIncrement: true,
//         comment: '日志ID'
//       },
//       doc_id: {
//         type: DataTypes.BIGINT,
//         allowNull: false,
//         comment: '关联文档ID',
//         references: {
//           model: 't_knowledge_doc',
//           key: 'id'
//         }
//       },
//       operate_user_id: {
//         type: DataTypes.BIGINT,
//         allowNull: false,
//         comment: '操作人ID',
//         references: {
//           model: 't_user',
//           key: 'id'
//         }
//       },
//       operate_type: {
//         type: DataTypes.TINYINT,
//         allowNull: false,
//         comment: '操作类型：0-查看，1-创建，2-编辑，3-删除，4-更新状态',
//         validate: {
//           isIn: [[0, 1, 2, 3, 4]]
//         }
//       },
//       operate_ip: {
//         type: DataTypes.STRING(50),
//         allowNull: true,
//         comment: '操作IP地址'
//       },
//       operate_content: {
//         type: DataTypes.STRING(500),
//         allowNull: true,
//         comment: '操作内容描述'
//       },
//       operate_time: {
//         type: DataTypes.DATE,
//         allowNull: false,
//         defaultValue: DataTypes.NOW,
//         comment: '操作时间'
//       }
//     },
//     {
//       tableName: 't_knowledge_operate_log',
//       timestamps: false,
//       underscored: true,
//       indexes: [
//         {
//           name: 'idx_log_doc_time',
//           fields: ['doc_id', 'operate_time'] // 普通索引：按文档+时间查询日志
//         }
//       ]
//     }
//   );

//   // 关联关系定义
//   KnowledgeOperateLog.associate = (models) => {
//     // 1. 日志 -> 知识文档：多对1
//     KnowledgeOperateLog.belongsTo(models.KnowledgeDoc, {
//       foreignKey: 'doc_id',
//       as: 'document',
//       onDelete: 'CASCADE',
//       onUpdate: 'CASCADE'
//     });

//     // 2. 日志 -> 操作人：多对1
//     KnowledgeOperateLog.belongsTo(models.User, {
//       foreignKey: 'operate_user_id',
//       as: 'operator',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });
//   };

//   // 业务枚举常量
//   KnowledgeOperateLog.OPERATE_TYPE = {
//     VIEW: 0,         // 查看
//     CREATE: 1,       // 创建
//     EDIT: 2,         // 编辑
//     DELETE: 3,       // 删除
//     UPDATE_STATUS: 4 // 更新状态
//   };

//   return KnowledgeOperateLog;
// };