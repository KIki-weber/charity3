import { DataTypes, Model } from "sequelize";

class Payout extends Model {
  static initModel(sequelize) {
    Payout.init(
      {
        paymentReference: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        amount: {
          type: DataTypes.DECIMAL(12, 2),
          allowNull: false,
        },
        currency: {
          type: DataTypes.STRING(3),
          allowNull: false,
          defaultValue: "ETB",
        },
        reason: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        recipientAccountNumber: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        paymentMethod: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        status: {
          type: DataTypes.STRING,
          allowNull: false,
          defaultValue: "pending",
        },
        providerStatus: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        providerTransactionId: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        createdBy: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        lastStatusCheckAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        modelName: "Payout",
        tableName: "payouts",
        timestamps: true,
        underscored: false,
      }
    );

    return Payout;
  }
}

export default Payout;
