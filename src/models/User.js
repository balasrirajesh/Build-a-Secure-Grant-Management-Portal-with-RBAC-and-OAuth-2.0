const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    name: {
      type:      DataTypes.STRING(150),
      allowNull: false,
    },
    email: {
      type:      DataTypes.STRING(255),
      allowNull: false,
      unique:    true,
      validate:  { isEmail: true },
    },
    /** Null for OAuth-only accounts */
    password_hash: {
      type:      DataTypes.STRING,
      allowNull: true,
    },
    oauth_provider: {
      type:      DataTypes.STRING(50),
      allowNull: true,
    },
    oauth_id: {
      type:      DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName:  'users',
    underscored: true,
  }
);

module.exports = User;
