import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import test from "node:test";

import SantimpaySdk from "santimpay-wallet-sdk";
import { createDonationCheckout } from "../controllers/paymentController.js";
import { Donation } from "../models/index.js";

test("donations always start hosted checkout, including legacy direct-payment requests", async () => {
  const { privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const envKeys = [
    "SANTIMPAY_MERCHANT_ID",
    "SANTIMPAY_PRIVATE_KEY",
    "SANTIMPAY_PRIVATE_KEY_PATH",
    "SANTIMPAY_PUBLIC_KEY",
    "SANTIMPAY_PUBLIC_KEY_PATH",
    "PUBLIC_API_URL",
    "PUBLIC_SITE_URL",
  ];
  const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const originalCreate = Donation.create;
  const originalGeneratePaymentUrl = SantimpaySdk.prototype.generatePaymentUrl;
  const originalDirectPayment = SantimpaySdk.prototype.directPayment;
  let createdDonation;
  let checkoutArguments;

  try {
    process.env.SANTIMPAY_MERCHANT_ID = "test-merchant";
    process.env.SANTIMPAY_PRIVATE_KEY = privateKey;
    delete process.env.SANTIMPAY_PRIVATE_KEY_PATH;
    delete process.env.SANTIMPAY_PUBLIC_KEY;
    delete process.env.SANTIMPAY_PUBLIC_KEY_PATH;
    process.env.PUBLIC_API_URL = "https://api.example.test";
    process.env.PUBLIC_SITE_URL = "https://donate.example.test";

    Donation.create = async (attributes) => {
      createdDonation = attributes;
      return {
        ...attributes,
        id: 1,
        update: async () => {},
      };
    };
    SantimpaySdk.prototype.generatePaymentUrl = async (...args) => {
      checkoutArguments = args;
      return "https://services.santimpay.com/checkout/test";
    };
    SantimpaySdk.prototype.directPayment = async () => {
      throw new Error("Direct payment must not be used for donations");
    };

    const response = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    await createDonationCheckout({
      body: {
        amount: 5,
        donorName: "Test donor",
        donorPhone: "+12025550123",
        receiptChannels: [],
        supportTarget: "organization",
        paymentMode: "direct",
        paymentMethod: "Telebirr",
      },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.checkoutUrl, "https://services.santimpay.com/checkout/test");
    assert.equal(createdDonation.paymentMode, "checkout");
    assert.equal(createdDonation.paymentMethod, null);
    assert.equal(checkoutArguments[1], 5);
    assert.equal(checkoutArguments[5], "https://api.example.test/api/payments/santimpay/callback");
  } finally {
    Donation.create = originalCreate;
    SantimpaySdk.prototype.generatePaymentUrl = originalGeneratePaymentUrl;
    SantimpaySdk.prototype.directPayment = originalDirectPayment;
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
  }
});
