const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Role = sequelize.define(
  'Role',
  {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    name: {
      type:      DataTypes.STRING(50),
      allowNull: false,
      unique:    true,
    },
  },
  {
    tableName:  'roles',
    underscored: true,
    timestamps:  false,
  }
);

module.exports = Role;
