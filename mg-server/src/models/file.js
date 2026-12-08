const { deleteStoredFile } = require("../services/storage/diskCleanup");
module.exports = (con, DataTypes) => {
  const File = con.define(
    "files",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      table_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      row_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      col_name: {
        type: DataTypes.STRING(50),
      },
      title: {
        type: DataTypes.STRING,
      },
      name_original: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name_used: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      ext: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      sizes: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATE,
        defaultValue: con.literal("CURRENT_TIMESTAMP"),
        allowNull: false,
      },
      sort: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
    },
    {
      indexes: [
        { name: "files_table_name_row_id", fields: ["table_name", "row_id"] },
        { name: "files_row_id_name_used", fields: ["row_id", "name_used"] },
      ],
      hooks: {
        beforeDestroy: async (file) => {
          await deleteStoredFile(file);
        },
      },
    },
  );
  return File;
};