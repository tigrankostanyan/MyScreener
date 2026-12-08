import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class NotificationDelivery extends Model<InferAttributes<NotificationDelivery>, InferCreationAttributes<NotificationDelivery>> {
  declare id: CreationOptional<string>;
  declare alertTriggerId: CreationOptional<string | null>;
  declare userId: CreationOptional<string>;
  declare channel: CreationOptional<string>;
  declare destination: CreationOptional<string | null>;
  declare status: CreationOptional<string>;
  declare attempts: CreationOptional<number>;
  declare maxAttempts: CreationOptional<number>;
  declare nextAttemptAt: CreationOptional<number | null>;
  declare lastAttemptAt: CreationOptional<number | null>;
  declare deliveredAt: CreationOptional<number | null>;
  declare lastError: CreationOptional<string | null>;
  declare payload: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
}

NotificationDelivery.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    alertTriggerId: { type: DataTypes.STRING(64), allowNull: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    channel: { type: DataTypes.STRING(32), allowNull: false },
    destination: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(32), allowNull: false },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    maxAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 4 },
    nextAttemptAt: { type: DataTypes.BIGINT, allowNull: true },
    lastAttemptAt: { type: DataTypes.BIGINT, allowNull: true },
    deliveredAt: { type: DataTypes.BIGINT, allowNull: true },
    lastError: { type: DataTypes.TEXT, allowNull: true },
    payload: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'NotificationDelivery',
    tableName: 'notification_deliveries',
    indexes: [
      { fields: ['status', 'next_attempt_at'] },
      { fields: ['user_id', 'created_at'] },
    ],
  }
);
