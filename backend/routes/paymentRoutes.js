import express from "express";

import {
  checkDonationStatus,
  createDonationCheckout,
  getPaymentMethods,
  getDonationReceipt,
  handleSantimPayCallback,
  resendDonationReceipt,
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/donations", createDonationCheckout);
router.get("/methods", getPaymentMethods);
router.get("/receipts/:receiptToken", getDonationReceipt);
router.post("/receipts/:receiptToken/check-status", checkDonationStatus);
router.post("/receipts/:receiptToken/resend", resendDonationReceipt);
router.post("/santimpay/callback", handleSantimPayCallback);

export default router;
