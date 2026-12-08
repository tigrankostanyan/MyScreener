import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class ExchangeAccount extends Model<InferAttributes<ExchangeAccount>, InferCreationAttributes<ExchangeAccount>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare exchange: string;
  declare label: CreationOptional<string | null>;
  declare mode: string;
  declare status: string;
  declare apiKeyEnc: string;
  declare apiSecretEnc: string;
  declare passphraseEnc: CreationOptional<string | null>;
  declare lastValidatedAt: CreationOptional<number | null>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

ExchangeAccount.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    exchange: { type: DataTypes.STRING(32), allowNull: false },
    label: { type: DataTypes.STRING(255), allowNull: true },
    mode: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'PAPER' },
    status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'ACTIVE' },
    apiKeyEnc: { type: DataTypes.TEXT, allowNull: false },
    apiSecretEnc: { type: DataTypes.TEXT, allowNull: false },
    passphraseEnc: { type: DataTypes.TEXT, allowNull: true },
    lastValidatedAt: { type: DataTypes.BIGINT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'ExchangeAccount',
    tableName: 'exchange_accounts',
  }
);
