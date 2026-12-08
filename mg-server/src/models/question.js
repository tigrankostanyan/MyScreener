function deriveQuestionCategory(text) {
  const value = String(text || "").toLowerCase();
  if (value.includes("խաչմերուկ")) return "intersection";
  if (value.includes("նշան") || value.includes("գծանշում")) return "signs";
  return "general";
}

module.exports = (con, DataTypes) => {
  const Question = con.define(
    "questions",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      row_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      table_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      question: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      category: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      correctAnswerIndex: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      number: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      options: {
        type: DataTypes.JSON(),
        allowNull: true,
      },
      date: {
        type: DataTypes.DATE,
        defaultValue: con.literal("CURRENT_TIMESTAMP"),
        allowNull: false,
      },
    },
    {
      indexes: [
        {
          name: "questions_row_id_table_name_index",
          fields: ["row_id", "table_name"],
        },
        {
          name: "questions_owner_number_idx",
          fields: ["table_name", "row_id", "number"],
        },
        {
          name: "questions_table_name_category_idx",
          fields: ["table_name", "category"],
        },
      ],
      hooks: {
        beforeSave: (row) => {
          if (row.changed("question") || !row.category) {
            row.category = deriveQuestionCategory(row.question);
          }
        },
      },
    },
  );
  Question.deriveCategory = deriveQuestionCategory;
  return Question;
};
