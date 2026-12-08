import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class AlertRule extends Model<InferAttributes<AlertRule>, InferCreationAttributes<AlertRule>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare name: CreationOptional<string | null>;
  declare enabled: CreationOptional<number>;
  declare symbols: CreationOptional<string | null>;
  declare exchanges: CreationOptional<string | null>;
  declare marketTypes: CreationOptional<string | null>;
  declare logic: CreationOptional<string>;
  declare conditionsJson: CreationOptional<string | null>;
  declare cooldownSeconds: CreationOptional<number>;
  declare lastTriggeredAt: CreationOptional<number | null>;
  declare notifyChannels: CreationOptional<string>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

AlertRule.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: true },
    enabled: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    symbols: { type: DataTypes.TEXT, allowNull: true },
    exchanges: { type: DataTypes.TEXT, allowNull: true },
    marketTypes: { type: DataTypes.TEXT, allowNull: true },
    logic: { type: DataTypes.STRING(8), allowNull: false, defaultValue: 'AND' },
    conditionsJson: { type: DataTypes.TEXT, allowNull: true },
    cooldownSeconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 300 },
    lastTriggeredAt: { type: DataTypes.BIGINT, allowNull: true },
    notifyChannels: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'IN_APP' },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'AlertRule',
    tableName: 'alert_rules',
  }
);
