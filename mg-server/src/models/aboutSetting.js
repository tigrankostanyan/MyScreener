module.exports = (sequelize, DataTypes) => {
  const AboutSetting = sequelize.define(
    "AboutSetting",
    {
      title: {
        type: DataTypes.STRING,
        defaultValue: "Անվտանգ վարում սովորելու լավագույն վայրը",
      },
      description: {
        type: DataTypes.TEXT,
        defaultValue:
          "Մենք տրամադրում ենք բարձրակարգ վարորդական կրթություն անհատական մոտեցմամբ, ժամանակակից մեքենաներով և անվտանգության վրա հիմնված ուսուցման մեթոդներով:",
      },
      image_url: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "about_settings",
      timestamps: true,
    },
  );

  return AboutSetting;
};
