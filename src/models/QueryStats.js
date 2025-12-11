const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/db.js');
const crypto  = require('crypto');

const QueryStats = sequelize.define('QueryStats', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    comment: '自增ID'
  },
  chatContentId: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    defaultValue: () => crypto.randomUUID(),
    comment: '查询 ID'
  },
  hit: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  hitParent: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  count: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  countParent: {
    type: DataTypes.STRING(50),
    allowNull: true
  }
}, {
  tableName: 't_query_stats',
  timestamps: true, // 自动生成 created_at/updated_at
  underscored: true, // 字段名下划线格式
  paranoid: true, // 软删除（deleted_at）
  comment: '查询信息统计表'
});

module.exports = {
    QueryStats
};