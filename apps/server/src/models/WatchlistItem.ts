import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class WatchlistItem extends Model<InferAttributes<WatchlistItem>, InferCreationAttributes<WatchlistItem>> {
  declare id: CreationOptional<string>;
  declare watchlistId: CreationOptional<string | null>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare marketType: CreationOptional<string | null>;
  declare notes: CreationOptional<string | null>;
  declare addedAt: CreationOptional<number | null>;
}

WatchlistItem.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    watchlistId: { type: DataTypes.STRING(64), allowNull: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    marketType: { type: DataTypes.STRING(32), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    addedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'WatchlistItem',
    tableName: 'watchlist_items',
    indexes: [
      {
        unique: true,
        fields: ['watchlist_id', 'symbol', 'exchange', 'market_type'],
      },
    ],
  }
);
