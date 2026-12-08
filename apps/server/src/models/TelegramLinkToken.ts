import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class TelegramLinkToken extends Model<InferAttributes<TelegramLinkToken>, InferCreationAttributes<TelegramLinkToken>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string>;
  declare tokenHash: CreationOptional<string>;
  declare expiresAt: CreationOptional<number>;
  declare usedAt: CreationOptional<number | null>;
  declare createdAt: CreationOptional<number>;
}

TelegramLinkToken.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    tokenHash: { type: DataTypes.STRING(128), allowNull: false, unique: true },
    expiresAt: { type: DataTypes.BIGINT, allowNull: false },
    usedAt: { type: DataTypes.BIGINT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: false },
  },
  {
    sequelize,
    modelName: 'TelegramLinkToken',
    tableName: 'telegram_link_tokens',
    indexes: [
      { fields: ['token_hash'] },
      { fields: ['user_id'] },
    ],
  }
);
