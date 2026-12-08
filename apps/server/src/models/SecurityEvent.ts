import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class SecurityEvent extends Model<InferAttributes<SecurityEvent>, InferCreationAttributes<SecurityEvent>> {
  declare id: CreationOptional<number>;
  declare event: string;
  declare level: CreationOptional<'info' | 'warn' | 'error'>;
  declare userId: CreationOptional<string | null>;
  declare ip: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare details: CreationOptional<string | null>;
  declare route: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number>;
}

SecurityEvent.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    event: { type: DataTypes.STRING(100), allowNull: false },
    level: { type: DataTypes.ENUM('info', 'warn', 'error'), allowNull: false, defaultValue: 'info' },
    userId: { type: DataTypes.STRING(64), allowNull: true, field: 'user_id' },
    ip: { type: DataTypes.STRING(45), allowNull: true },
    userAgent: { type: DataTypes.STRING(512), allowNull: true, field: 'user_agent' },
    details: { type: DataTypes.TEXT, allowNull: true },
    route: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: false, field: 'created_at' },
  },
  {
    sequelize,
    modelName: 'SecurityEvent',
    tableName: 'security_events',
    indexes: [
      { fields: ['event'] },
      { fields: ['level'] },
      { fields: ['created_at'] },
    ],
  }
);
