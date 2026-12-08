import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class Watchlist extends Model<InferAttributes<Watchlist>, InferCreationAttributes<Watchlist>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare name: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
}

Watchlist.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'Watchlist',
    tableName: 'watchlists',
  }
);
