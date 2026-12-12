import { DataTypes, Model } from "sequelize";

class Donation extends Model {
  static initModel(sequelize) {
    Donation.init(
      {
        paymentReference: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        receiptToken: {
          type: DataTypes.STRING(64),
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
        receiptChannels: {
          type: DataTypes.JSON,
          allowNull: false,
        },
        receiptDeliveryStatus: {
          type: DataTypes.STRING,
          allowNull: false,
          defaultValue: "pending",
        },
        donorName: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        donorEmail: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        donorPhone: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        fundraiserId: {
          type: DataTypes.INTEGER,
          allowNull: true,
        },
        designationType: {
          type: DataTypes.STRING,
          allowNull: false,
          defaultValue: "organization",
        },
        designationId: {
          type: DataTypes.INTEGER,
          allowNull: true,
        },
        designationName: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        paymentMode: {
          type: DataTypes.STRING,
          allowNull: false,
          defaultValue: "checkout",
        },
        paymentMethod: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        paidAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        lastStatusCheckAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        modelName: "Donation",
        tableName: "donations",
        timestamps: true,
        underscored: false,
      }
    );

    return Donation;
  }
}

export default Donation;
