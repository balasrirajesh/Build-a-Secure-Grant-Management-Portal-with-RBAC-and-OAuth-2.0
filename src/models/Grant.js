const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Grant = sequelize.define(
  'Grant',
  {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    title: {
      type:      DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type:      DataTypes.TEXT,
      allowNull: false,
    },
    amount: {
      type:      DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    grantor_id: {
      type:       DataTypes.UUID,
      allowNull:  false,
      references: { model: 'users', key: 'id' },
      onDelete:   'CASCADE',
    },
  },
  {
    tableName:  'grants',
    underscored: true,
  }
);

module.exports = Grant;
