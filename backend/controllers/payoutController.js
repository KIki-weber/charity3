import { randomUUID } from "node:crypto";

import { createSantimpaySdk } from "../config/santimpay.js";
import { Payout, sequelize } from "../models/index.js";
import { normalizeProviderStatus, toMinorUnits } from "../utils/paymentUtils.js";

const getConfiguredMethods = () =>
  (process.env.SANTIMPAY_PAYOUT_METHODS || "")
    .split(",")
    .map((method) => method.trim())
    .filter(Boolean);

const maskAccount = (account) => {
  const digits = String(account);
  return digits.length > 4 ? `${"*".repeat(digits.length - 4)}${digits.slice(-4)}` : "****";
};

const serializePayout = (payout) => ({
  id: payout.id,
  paymentReference: payout.paymentReference,
  amount: payout.amount,
  currency: payout.currency,
  reason: payout.reason,
  recipientAccount: maskAccount(payout.recipientAccountNumber),
  paymentMethod: payout.paymentMethod,
  status: payout.status,
  providerStatus: payout.providerStatus,
  providerTransactionId: payout.providerTransactionId,
  createdAt: payout.createdAt,
});

export const getPayoutMethods = (req, res) =>
  res.status(200).json({ methods: getConfiguredMethods() });

export const listPayouts = async (req, res) => {
  try {
    const payouts = await Payout.findAll({ order: [["createdAt", "DESC"]], limit: 50 });
    return res.status(200).json(payouts.map(serializePayout));
  } catch (error) {
    console.error("Failed to load payout records:", error);
    return res.status(500).json({ message: "Failed to load payout records" });
  }
};

export const applyVerifiedPayoutStatus = async (payoutId, providerData, providerStatus) => {
  let payout;
  await sequelize.transaction(async (transaction) => {
    payout = await Payout.findByPk(payoutId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!payout) throw Object.assign(new Error("Payout not found"), { status: 404 });

    const updates = {
      providerStatus,
      providerTransactionId: providerData?.txnId
        ? String(providerData.txnId)
        : payout.providerTransactionId,
    };

    if (payout.status !== "completed" && ["COMPLETED", "SUCCESS"].includes(providerStatus)) {
      updates.status = "completed";
    } else if (payout.status !== "completed" && ["FAILED", "DECLINED", "CANCELLED"].includes(providerStatus)) {
      updates.status = "failed";
    }

    await payout.update(updates, { transaction });
  });
  return payout;
};

export const createPayout = async (req, res) => {
  const { amount, reason, recipientAccountNumber, paymentMethod, confirmPayout } = req.body;
  const amountMinorUnits = toMinorUnits(amount);
  const account = typeof recipientAccountNumber === "string"
    ? recipientAccountNumber.replace(/[\s-]/g, "")
    : "";
  const methods = getConfiguredMethods();

  if (!methods.length) {
    return res.status(503).json({ message: "No SantimPay payout methods are configured" });
  }
  if (
    confirmPayout !== true ||
    amountMinorUnits === null ||
    typeof reason !== "string" || reason.trim().length < 4 || reason.trim().length > 160 ||
    !/^\+?\d{7,30}$/.test(account) ||
    typeof paymentMethod !== "string" || !methods.includes(paymentMethod)
  ) {
    return res.status(400).json({
      message: "Confirm the payout and provide a valid amount, reason, recipient account, and configured payment method.",
    });
  }
  if (!process.env.PUBLIC_API_URL) {
    return res.status(503).json({ message: "PUBLIC_API_URL must be configured for payment notifications" });
  }
  const sdk = createSantimpaySdk();
  if (!sdk) return res.status(503).json({ message: "SantimPay merchant credentials are not configured" });
  let payout;
  try {
    payout = await Payout.create({
      paymentReference: `payout_${randomUUID().replace(/-/g, "")}`,
      amount: (amountMinorUnits / 100).toFixed(2),
      currency: "ETB",
      reason: reason.trim(),
      recipientAccountNumber: account,
      paymentMethod,
      status: "pending",
      createdBy: req.admin.id,
    });
  } catch (error) {
    console.error("Failed to create payout record:", error);
    return res.status(500).json({ message: "Unable to create payout record" });
  }

  try {
    const result = await sdk.sendToCustomer(
      payout.paymentReference,
      Number(payout.amount),
      payout.reason,
      payout.recipientAccountNumber,
      payout.paymentMethod,
      `${process.env.PUBLIC_API_URL.replace(/\/+$/, "")}/api/payments/santimpay/callback`
    );
    const providerStatus = normalizeProviderStatus(result);
    if (providerStatus) {
      payout = await applyVerifiedPayoutStatus(payout.id, result, providerStatus);
    }
    return res.status(201).json({
      message: "Payout request accepted by SantimPay",
      payout: serializePayout(payout),
    });
  } catch (error) {
    await payout.update({ status: "request_failed" });
    console.error("SantimPay payout request failed:", error?.message || String(error));
    return res.status(502).json({
      message: "Payout request could not be confirmed. Check this reference's status before retrying.",
      paymentReference: payout.paymentReference,
    });
  }
};

export const checkPayoutStatus = async (req, res) => {
  let payout;
  try {
    payout = await Payout.findByPk(req.params.id);
  } catch (error) {
    console.error("Failed to load payout for status check:", error);
    return res.status(500).json({ message: "Failed to check payout status" });
  }
  if (!payout) return res.status(404).json({ message: "Payout not found" });
  if (["completed", "failed"].includes(payout.status)) {
    return res.status(200).json(serializePayout(payout));
  }

  const now = Date.now();
  if (payout.lastStatusCheckAt && now - new Date(payout.lastStatusCheckAt).getTime() < 30000) {
    return res.status(200).json(serializePayout(payout));
  }
  const sdk = createSantimpaySdk();
  if (!sdk) return res.status(503).json({ message: "SantimPay merchant credentials are not configured" });

  try {
    await payout.update({ lastStatusCheckAt: new Date(now) });
    const result = await sdk.checkTransactionStatus(payout.paymentReference);
    const providerData = result?.data ?? result;
    const providerStatus = normalizeProviderStatus(providerData);
    if (!providerStatus) {
      return res.status(502).json({ message: "SantimPay returned no payout status" });
    }
    if (providerData.id && String(providerData.id) !== payout.paymentReference) {
      return res.status(502).json({ message: "SantimPay returned a different payout reference" });
    }
    const providerAmount = providerData.totalAmount ?? providerData.amount;
    if (providerAmount !== undefined && toMinorUnits(providerAmount) !== toMinorUnits(payout.amount)) {
      return res.status(502).json({ message: "SantimPay payout amount does not match the recorded request" });
    }
    if (providerData.currency && providerData.currency !== "ETB") {
      return res.status(502).json({ message: "SantimPay payout currency does not match the recorded request" });
    }

    const updatedPayout = await applyVerifiedPayoutStatus(payout.id, providerData, providerStatus);
    return res.status(200).json(serializePayout(updatedPayout));
  } catch (error) {
    console.error("SantimPay payout status check failed:", error?.message || String(error));
    return res.status(502).json({ message: "Unable to verify payout status with SantimPay" });
  }
};
