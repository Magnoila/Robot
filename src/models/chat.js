const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/db.js');
const crypto  = require('crypto');

const Chat = sequelize.define('Chat', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '会话自增ID'
  },
  chatId: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    defaultValue: () => crypto.randomUUID(),
    comment: '会话唯一标识（UUID）'
  },
  userId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '关联用户ID'
  },
  chatTitle: {
    type: DataTypes.STRING(200),
    allowNull: true,
    defaultValue: '新会话',
    comment: '会话标题（可由首条Query生成）'
  },
  status: {
    type: DataTypes.ENUM('active', 'closed'),
    allowNull: false,
    defaultValue: 'active',
    comment: '会话状态'
  }
}, {
  tableName: 't_chat',
  timestamps: true, // 自动生成 created_at/updated_at
  underscored: true, // 字段名下划线格式
  paranoid: true, // 软删除（deleted_at）
  comment: '用户会话主表'
});

module.exports = {
    Chat
};