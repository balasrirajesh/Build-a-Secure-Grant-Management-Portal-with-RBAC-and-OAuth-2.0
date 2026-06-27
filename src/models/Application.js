const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Sequelize's ENUM maps to TEXT in SQLite (used for tests).
 * In PostgreSQL it creates a proper ENUM type via sync/migrations.
 */
const STATUS_ENUM =
  process.env.NODE_ENV === 'test'
    ? DataTypes.STRING(20)
    : DataTypes.ENUM('submitted', 'under_review', 'approved', 'rejected');

const Application = sequelize.define(
  'Application',
  {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    grant_id: {
      type:       DataTypes.UUID,
      allowNull:  false,
      references: { model: 'grants', key: 'id' },
      onDelete:   'CASCADE',
    },
    grantee_id: {
      type:       DataTypes.UUID,
      allowNull:  false,
      references: { model: 'users', key: 'id' },
      onDelete:   'CASCADE',
    },
    proposal: {
      type:      DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type:         STATUS_ENUM,
      defaultValue: 'submitted',
    },
  },
  {
    tableName:  'applications',
    underscored: true,
  }
);

module.exports = Application;
