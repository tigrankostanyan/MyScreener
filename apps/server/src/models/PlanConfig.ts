import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class PlanConfig extends Model<InferAttributes<PlanConfig>, InferCreationAttributes<PlanConfig>> {
  declare id: string; // 'FREE' | 'PRO' | 'ADVANCED'
  declare name: string;
  declare description: string;
  declare badge: CreationOptional<string | null>;
  declare priceMonthlyUsd: number;
  declare priceYearlyUsd: number;
  declare popular: CreationOptional<number>;
  declare enabled: CreationOptional<number>;
  declare featuresJson: string;
  declare limitsJson: string;
  declare updatedAt: CreationOptional<number | null>;
}

PlanConfig.init(
  {
    id: { type: DataTypes.STRING(32), primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    badge: { type: DataTypes.STRING(64), allowNull: true },
    priceMonthlyUsd: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0, field: 'price_monthly_usd' },
    priceYearlyUsd: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0, field: 'price_yearly_usd' },
    popular: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
    enabled: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    featuresJson: { type: DataTypes.TEXT, allowNull: false, defaultValue: '[]', field: 'features_json' },
    limitsJson: { type: DataTypes.TEXT, allowNull: false, defaultValue: '{}', field: 'limits_json' },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'updated_at' },
  },
  {
    sequelize,
    modelName: 'PlanConfig',
    tableName: 'plan_configs',
  },
);
