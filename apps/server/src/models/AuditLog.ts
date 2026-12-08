import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class AuditLog extends Model<InferAttributes<AuditLog>, InferCreationAttributes<AuditLog>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare action: CreationOptional<string | null>;
  declare resource: CreationOptional<string | null>;
  declare resourceId: CreationOptional<string | null>;
  declare detailsJson: CreationOptional<string | null>;
  declare ipAddress: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
}

AuditLog.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    action: { type: DataTypes.STRING(128), allowNull: true },
    resource: { type: DataTypes.STRING(128), allowNull: true },
    resourceId: { type: DataTypes.STRING(64), allowNull: true },
    detailsJson: { type: DataTypes.TEXT, allowNull: true },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'AuditLog',
    tableName: 'audit_logs',
  }
);
