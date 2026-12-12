import { DataTypes, Model } from "sequelize";

class FundraisingChallenge extends Model {
  static initModel(sequelize) {
    FundraisingChallenge.init(
      {
        slug: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        title: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        beneficiaryName: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        story: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        goalAmount: {
          type: DataTypes.DECIMAL(12, 2),
          allowNull: false,
        },
        contactEmail: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        contactPhone: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        status: {
          type: DataTypes.STRING,
          allowNull: false,
          defaultValue: "pending_review",
        },
        moderationNote: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
      },
      {
        sequelize,
        modelName: "FundraisingChallenge",
        tableName: "fundraising_challenges",
        timestamps: true,
        underscored: false,
      }
    );

    return FundraisingChallenge;
  }
}

export default FundraisingChallenge;
