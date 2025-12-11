const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/db.js');
const { Chat } = require('./chat');

const ChatContent = sequelize.define('ChatContent', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '消息自增ID'
  },
  chatContentId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '消息内容业务ID'
  },
  chatId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    // references: { model: Chat, key: 'chatId' },
    // onUpdate: 'CASCADE',
    // onDelete: 'CASCADE',
    comment: '关联会话ID'
  },
  userId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '消息发送者ID'
  },
  role: {
    type: DataTypes.ENUM('user', 'llm'),
    allowNull: false,
    comment: '发送者角色（user/llm）'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '消息内容（用户Query/LLM回复）'
  },
  messageOrder: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '消息顺序（1,2,3...）'
  },
  messageStatus: {
    type: DataTypes.ENUM('pending', 'success', 'failed'),
    allowNull: false,
    defaultValue: 'success',
    comment: '消息状态'
  }
}, {
  tableName: 't_chat_content',
  timestamps: true,
  underscored: true,
  paranoid: true,
  comment: '会话消息表（核心）',
  indexes: [{
    name: 'idx_chat_order',
    fields : ['chat_id', 'message_order'],
    // idx_user_time: ['user_id', 'created_at']
  }]
});

// 关联：1个会话对应多条消息
// Chat.hasMany(ChatContent, { foreignKey: 'chat_id', as: 'messages' });
// ChatContent.belongsTo(Chat, { foreignKey: 'chat_id', as: 'chat' });

// 索引优化（核心筛选/排序字段）
// ChatContent.addIndex(['role', 'created_at', 'content'], { name: 'idx_user_query_stat' });
// ChatContent.addIndex(['chat_id', 'message_order'], { name: 'idx_chat_order' });
// ChatContent.addIndex(['user_id', 'created_at'], { name: 'idx_user_time' });

module.exports = {
    ChatContent
};