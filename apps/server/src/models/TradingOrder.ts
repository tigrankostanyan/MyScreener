import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class TradingOrder extends Model<InferAttributes<TradingOrder>, InferCreationAttributes<TradingOrder>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare accountId: string;
  declare exchange: string;
  declare marketType: string;
  declare symbol: string;
  declare side: string;
  declare type: string;
  declare timeInForce: string;
  declare quantity: number;
  declare price: CreationOptional<number | null>;
  declare status: string;
  declare mode: string;
  declare filledQuantity: number;
  declare avgFillPrice: CreationOptional<number | null>;
  declare clientOrderId: CreationOptional<string | null>;
  declare exchangeOrderId: CreationOptional<string | null>;
  declare error: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

TradingOrder.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    accountId: { type: DataTypes.STRING(64), allowNull: false },
    exchange: { type: DataTypes.STRING(32), allowNull: false },
    marketType: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'SPOT' },
    symbol: { type: DataTypes.STRING(64), allowNull: false },
    side: { type: DataTypes.STRING(16), allowNull: false },
    type: { type: DataTypes.STRING(32), allowNull: false },
    timeInForce: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'GTC' },
    quantity: { type: DataTypes.DOUBLE, allowNull: false },
    price: { type: DataTypes.DOUBLE, allowNull: true },
    status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'NEW' },
    mode: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'PAPER' },
    filledQuantity: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
    avgFillPrice: { type: DataTypes.DOUBLE, allowNull: true },
    clientOrderId: { type: DataTypes.STRING(255), allowNull: true },
    exchangeOrderId: { type: DataTypes.STRING(255), allowNull: true },
    error: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'TradingOrder',
    tableName: 'trading_orders',
  }
);
