import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class BlacklistEntry extends Model<InferAttributes<BlacklistEntry>, InferCreationAttributes<BlacklistEntry>> {
  declare id: CreationOptional<string>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare category: CreationOptional<string | null>;
  declare reason: CreationOptional<string | null>;
  declare addedAt: CreationOptional<number | null>;
}

BlacklistEntry.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    category: { type: DataTypes.STRING(64), allowNull: true },
    reason: { type: DataTypes.TEXT, allowNull: true },
    addedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'BlacklistEntry',
    tableName: 'blacklist_entries',
  }
);
