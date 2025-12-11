const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/db.js');
/**
 * 知识文档表模型（t_knowledge_doc）- 核心业务表
 */


const KnowledgeDoc = sequelize.define(
  'KnowledgeDoc',
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      comment: '文档ID'
    },
    docId: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      comment: '业务ID'
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '文档名称'
    },
    business: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: "业务名称",
    },
    scene: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: "场景名称"
    },
    // business_id: {
    //   type: DataTypes.BIGINT,
    //   allowNull: false,
    //   comment: '关联业务类型ID（冗余优化）',
    //   references: {
    //     model: 't_business_type',
    //     key: 'id'
    //   }
    // },
    // scene_id: {
    //   type: DataTypes.BIGINT,
    //   allowNull: false,
    //   comment: '关联场景ID',
    //   references: {
    //     model: 't_scene',
    //     key: 'id'
    //   }
    // },
    // create_type: {
    //   type: DataTypes.TINYINT,
    //   allowNull: false,
    //   comment: '创建方式：0-手动输入，1-文件上传',
    //   validate: {
    //     isIn: [[0, 1]]
    //   }
    // },
    // file_path: {
    //   type: DataTypes.STRING(255),
    //   allowNull: true,
    //   comment: '文件路径（仅PDF上传时存储）'
    // },
    // file_size: {
    //   type: DataTypes.BIGINT,
    //   allowNull: true,
    //   comment: '文件大小（字节，仅上传时填写）'
    // },
    // file_format: {
    //   type: DataTypes.STRING(20),
    //   allowNull: true,
    //   defaultValue: 'PDF',
    //   comment: '文件格式（固定为PDF，仅上传时填写）'
    // },
    content: {
      type: DataTypes.TEXT('long'), // 对应 MySQL LONGTEXT
      allowNull: true,
      comment: '文本内容'
    },
    // content_path: {
    //   type: DataTypes.STRING(100),
    //   allowNull: false,
    //   comment: '内容路径'
    // },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
      comment: '文档状态： 0-生效中, 1-已失效',
      validate: {
        isIn: [[0, 1]]
      }
    },
    hitTime: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: '命中次数',
    },
    // create_user_id: {
    //   type: DataTypes.BIGINT,
    //   allowNull: false,
    //   comment: '创建人ID',
    //   references: {
    //     model: 't_user',
    //     key: 'id'
    //   }
    // },
    // update_user_id: {
    //   type: DataTypes.BIGINT,
    //   allowNull: false,
    //   comment: '最后更新人ID',
    //   references: {
    //     model: 't_user',
    //     key: 'id'
    //   }
    // },
    // create_time: {
    //   type: DataTypes.DATE,
    //   allowNull: false,
    //   defaultValue: DataTypes.NOW,
    //   comment: '创建时间'
    // },
    // update_time: {
    //   type: DataTypes.DATE,
    //   allowNull: false,
    //   defaultValue: DataTypes.NOW,
    //   onUpdate: DataTypes.NOW,
    //   comment: '更新时间'
    // },
    remark: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '备注'
    }
  },
  {
    tableName: 't_knowledge_doc',
    // timestamps: false,
    underscored: true,
    indexes: [
      {
        name: 'uk_scene_doc',
        unique: true,
        fields: ['scene', 'title'] // 唯一索引：同一场景下文档名称唯一
      },
      {
        name: 'idx_doc_business_scene',
        fields: ['business', 'scene'] // 普通索引：按业务+场景筛选
      },
      // {
      //   name: 'idx_doc_status',
      //   fields: ['doc_status'] // 普通索引：按状态筛选（如“生效中”）
      // },
      // {
      //   name: 'idx_doc_creator',
      //   fields: ['create_user_id'] // 普通索引：按创建人查询
      // }
    ]
  }
);

module.exports = {
    KnowledgeDoc
};

//   // 关联关系定义
//   KnowledgeDoc.associate = (models) => {
//     // 1. 文档 -> 业务类型：多对1
//     KnowledgeDoc.belongsTo(models.BusinessType, {
//       foreignKey: 'business_id',
//       as: 'business',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 2. 文档 -> 场景：多对1
//     KnowledgeDoc.belongsTo(models.Scene, {
//       foreignKey: 'scene_id',
//       as: 'scene',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 3. 文档 -> 创建人：多对1
//     KnowledgeDoc.belongsTo(models.User, {
//       foreignKey: 'create_user_id',
//       as: 'creator',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 4. 文档 -> 最后更新人：多对1
//     KnowledgeDoc.belongsTo(models.User, {
//       foreignKey: 'update_user_id',
//       as: 'updater',
//       onDelete: 'RESTRICT',
//       onUpdate: 'CASCADE'
//     });

//     // 5. 文档 -> 操作日志：1对多
//     KnowledgeDoc.hasMany(models.KnowledgeOperateLog, {
//       foreignKey: 'doc_id',
//       as: 'operationLogs',
//       onDelete: 'CASCADE', // 删除文档时同步删除日志
//       onUpdate: 'CASCADE'
//     });
//   };

//   // 业务枚举常量（核心！开发时直接引用）
//   KnowledgeDoc.CREATE_TYPE = {
//     MANUAL_INPUT: 0, // 手动输入
//     FILE_UPLOAD: 1   // 文件上传
//   };

//   KnowledgeDoc.STATUS = {
//     DRAFT: 0,        // 草稿
//     ACTIVATING: 1,   // 生效中
//     ACTIVATED: 2,    // 已生效
//     INVALID: 3       // 已失效
//   };

//   return KnowledgeDoc;
// };