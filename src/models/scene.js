// /**
//  * 场景表模型（t_scene）
//  */
// module.exports = (sequelize, DataTypes) => {
//   const Scene = sequelize.define(
//     'Scene',
//     {
//       id: {
//         type: DataTypes.BIGINT,
//         primaryKey: true,
//         autoIncrement: true,
//         comment: '场景ID'
//       },
//       scene_name: {
//         type: DataTypes.STRING(100),
//         allowNull: false,
//         comment: '场景名称（如：资质审核、商品上架）'
//       },
//       business_id: {
//         type: DataTypes.BIGINT,
//         allowNull: false,
//         comment: '关联业务类型ID',
//         references: {
//           model: 't_business_type', // 关联的数据库表名
//           key: 'id'
//         }
//       },
//       scene_desc: {
//         type: DataTypes.STRING(500),
//         allowNull: true,
//         comment: '场景描述'
//       },
//       status: {
//         type: DataTypes.TINYINT,
//         allowNull: false,
//         defaultValue: 1,
//         comment: '状态：0-禁用，1-启用',
//         validate: {
//           isIn: [[0, 1]]
//         }
//       },
//       create_time: {
//         type: DataTypes.DATE,
//         allowNull: false,
//         defaultValue: DataTypes.NOW,
//         comment: '创建时间'
//       },
//       update_time: {
//         type: DataTypes.DATE,
//         allowNull: false,
//         defaultValue: DataTypes.NOW,
//         onUpdate: DataTypes.NOW,
//         comment: '更新时间'
//       }
//     },
//     {
//       tableName: 't_scene',
//       timestamps: false,
//       underscored: true,
//       indexes: [
//         {
//           name: 'uk_business_scene',
//           unique: true,
//           fields: ['business_id', 'scene_name'] // 唯一索引：同一业务下场景名称唯一
//         },
//         {
//           name: 'idx_scene_business_status',
//           fields: ['business_id', 'status'] // 普通索引：按业务+状态查询场景
//         }
//       ]
//     }
//   );

//   // 关联关系定义
//   Scene.associate = (models) => {
//     // 1. 场景 -> 业务类型：多对1
//     Scene.belongsTo(models.BusinessType, {
//       foreignKey: 'business_id',
//       as: 'business',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 2. 场景 -> 知识文档：1对多
//     Scene.hasMany(models.KnowledgeDoc, {
//       foreignKey: 'scene_id',
//       as: 'documents',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });
//   };

//   // 业务枚举常量
//   Scene.STATUS = {
//     DISABLED: 0,
//     ENABLED: 1
//   };

//   return Scene;
// };