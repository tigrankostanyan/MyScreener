import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class AlertTrigger extends Model<InferAttributes<AlertTrigger>, InferCreationAttributes<AlertTrigger>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare ruleId: CreationOptional<string | null>;
  declare ruleName: CreationOptional<string | null>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare marketType: CreationOptional<string | null>;
  declare message: CreationOptional<string | null>;
  declare conditionType: CreationOptional<string | null>;
  declare metricValue: CreationOptional<string | null>;
  declare triggerPrice: CreationOptional<number | null>;
  declare channel: CreationOptional<string>;
  declare read: CreationOptional<number>;
  declare timestamp: CreationOptional<number | null>;
}

AlertTrigger.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    ruleId: { type: DataTypes.STRING(64), allowNull: true },
    ruleName: { type: DataTypes.STRING(255), allowNull: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    marketType: { type: DataTypes.STRING(32), allowNull: true },
    message: { type: DataTypes.TEXT, allowNull: true },
    conditionType: { type: DataTypes.STRING(64), allowNull: true },
    metricValue: { type: DataTypes.STRING(255), allowNull: true },
    triggerPrice: { type: DataTypes.DOUBLE, allowNull: true },
    channel: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'IN_APP' },
    read: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    timestamp: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'AlertTrigger',
    tableName: 'alert_triggers',
    indexes: [
      { fields: ['user_id', 'timestamp'] },
      { fields: ['symbol', 'timestamp'] },
    ],
  }
);
