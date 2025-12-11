// /**
//  * 业务类型表模型（t_business_type）
//  */
// module.exports = (sequelize, DataTypes) => {
//   const BusinessType = sequelize.define(
//     'BusinessType',
//     {
//       id: {
//         type: DataTypes.BIGINT,
//         primaryKey: true,
//         autoIncrement: true,
//         comment: '业务类型ID'
//       },
//       business_name: {
//         type: DataTypes.STRING(100),
//         allowNull: false,
//         unique: true,
//         comment: '业务名称（唯一，如：商家入驻、商品管理）'
//       },
//       business_desc: {
//         type: DataTypes.STRING(500),
//         allowNull: true,
//         comment: '业务描述'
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
//       tableName: 't_business_type',
//       timestamps: false,
//       underscored: true,
//       indexes: [
//         {
//           name: 'idx_business_status',
//           fields: ['status']
//         }
//       ]
//     }
//   );

//   // 关联关系定义
//   BusinessType.associate = (models) => {
//     // 1. 业务类型 -> 场景：1对多
//     BusinessType.hasMany(models.Scene, {
//       foreignKey: 'business_id',
//       as: 'scenes',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 2. 业务类型 -> 知识文档：1对多（冗余关联，优化查询）
//     BusinessType.hasMany(models.KnowledgeDoc, {
//       foreignKey: 'business_id',
//       as: 'documents',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });
//   };

//   // 业务枚举常量
//   BusinessType.STATUS = {
//     DISABLED: 0,
//     ENABLED: 1
//   };

//   return BusinessType;
// };