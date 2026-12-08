module.exports = (con, DataTypes) => {
  const ProgramCard = con.define("program_cards", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    icon: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "car",
    },
    label: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    value: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
    },
    unit: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
    },
    schedule: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
    },
    note: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
    },
    sortControl: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    date: {
      type: DataTypes.DATE,
      defaultValue: con.literal("CURRENT_TIMESTAMP"),
      allowNull: false,
    },
  });
  return ProgramCard;
};
