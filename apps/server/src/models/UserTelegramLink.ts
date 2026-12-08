import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class UserTelegramLink extends Model<InferAttributes<UserTelegramLink>, InferCreationAttributes<UserTelegramLink>> {
  declare userId: CreationOptional<string>;
  declare telegramChatId: CreationOptional<string>;
  declare telegramUserId: CreationOptional<string>;
  declare telegramUsername: CreationOptional<string | null>;
  declare linkedAt: CreationOptional<number>;
  declare enabled: CreationOptional<number>;
  declare updatedAt: CreationOptional<number>;
}

UserTelegramLink.init(
  {
    userId: { type: DataTypes.STRING(64), primaryKey: true },
    telegramChatId: { type: DataTypes.STRING(64), allowNull: false },
    telegramUserId: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    telegramUsername: { type: DataTypes.STRING(128), allowNull: true },
    linkedAt: { type: DataTypes.BIGINT, allowNull: false },
    enabled: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    updatedAt: { type: DataTypes.BIGINT, allowNull: false },
  },
  {
    sequelize,
    modelName: 'UserTelegramLink',
    tableName: 'user_telegram_links',
    indexes: [
      { fields: ['telegram_chat_id'] },
      { fields: ['telegram_user_id'] },
    ],
  }
);
