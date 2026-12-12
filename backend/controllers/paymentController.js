import { randomBytes, randomUUID } from "node:crypto";

import { createSantimpaySdk } from "../config/santimpay.js";
import { Donation, FundraisingChallenge, Payout, Program, Project, sequelize } from "../models/index.js";
import { applyVerifiedPayoutStatus } from "./payoutController.js";
import { sendDonationReceipts } from "../services/donationReceipts.js";
import {
  amountsMatch,
  isValidEmail,
  isValidOptionalEmail,
  isValidSantimPayPhone,
  normalizeProviderStatus,
  toMinorUnits,
} from "../utils/paymentUtils.js";

const getDirectPaymentMethods = () =>
  (process.env.SANTIMPAY_DIRECT_PAYMENT_METHODS || "Telebirr")
    .split(",")
    .map((method) => method.trim())
    .filter(Boolean);

export const getPaymentMethods = (req, res) =>
  res.status(200).json({ directPaymentMethods: getDirectPaymentMethods() });

const getCheckoutConfigurationError = (channels) => {
  if (!process.env.PUBLIC_API_URL || !process.env.PUBLIC_SITE_URL) {
    return "PUBLIC_API_URL and PUBLIC_SITE_URL must be configured";
  }
  if (!createSantimpaySdk()) return "SantimPay merchant credentials are not configured";
  if (channels.includes("email") && (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL)) {
    return "Email receipt delivery is not configured";
  }
  if (
    channels.includes("whatsapp") &&
    (
      !process.env.WHATSAPP_ACCESS_TOKEN ||
      !process.env.WHATSAPP_PHONE_NUMBER_ID ||
      !process.env.WHATSAPP_GRAPH_API_VERSION ||
      !process.env.WHATSAPP_RECEIPT_TEMPLATE_NAME ||
      !process.env.WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE
    )
  ) {
    return "WhatsApp receipt delivery and its approved template are not configured";
  }
  return null;
};

export const createDonationCheckout = async (req, res) => {
  const {
    amount,
    donorName,
    donorEmail,
    donorPhone,
    receiptChannels,
    supportTarget = "organization",
    paymentMode = "checkout",
    paymentMethod,
  } = req.body;
  const amountMinorUnits = toMinorUnits(amount);
  const directPaymentMethods = getDirectPaymentMethods();
  const channels = Array.isArray(receiptChannels)
    ? [...new Set(receiptChannels.filter((channel) => ["email", "whatsapp"].includes(channel)))]
    : [];

  if (
    !["checkout", "direct"].includes(paymentMode) ||
    amountMinorUnits === null ||
    typeof donorName !== "string" || !donorName.trim() || donorName.trim().length > 120 ||
    !isValidOptionalEmail(donorEmail) ||
    (donorPhone && !isValidSantimPayPhone(donorPhone)) ||
    (paymentMode === "direct" && (!isValidSantimPayPhone(donorPhone) || !directPaymentMethods.includes(paymentMethod))) ||
    (channels.includes("whatsapp") && !isValidSantimPayPhone(donorPhone)) ||
    (channels.includes("email") && !isValidEmail(donorEmail))
  ) {
    return res.status(400).json({ message: "Enter a valid donation amount and name. A valid +251 phone number is required for direct payments or WhatsApp receipts." });
  }

  const configurationError = getCheckoutConfigurationError(channels);
  if (configurationError) {
    return res.status(503).json({ message: configurationError });
  }

  try {
    let fundraiser = null;
    let designationType = "organization";
    let designationId = null;
    let designationName = process.env.ORGANIZATION_NAME || "Organization";
    const [targetType, targetValue] = String(supportTarget).split(":", 2);

    if (targetType === "fundraiser" && targetValue) {
      fundraiser = await FundraisingChallenge.findOne({
        where: { slug: targetValue, status: "published" },
      });
      if (!fundraiser) return res.status(404).json({ message: "Fundraising challenge not found" });
      designationType = "fundraiser";
      designationId = fundraiser.id;
      designationName = fundraiser.title;
    } else if (targetType === "program" && /^\d+$/.test(targetValue || "")) {
      const program = await Program.findOne({
        where: { id: Number(targetValue), status: "active" },
      });
      if (!program) return res.status(404).json({ message: "Program not found" });
      designationType = "program";
      designationId = program.id;
      designationName = program.programName;
    } else if (targetType === "project" && /^\d+$/.test(targetValue || "")) {
      const project = await Project.findOne({
        where: { id: Number(targetValue), status: "active" },
      });
      if (!project) return res.status(404).json({ message: "Project not found" });
      designationType = "project";
      designationId = project.id;
      designationName = project.projectName;
    } else if (supportTarget !== "organization") {
      return res.status(400).json({ message: "Choose a valid donation destination" });
    }

    const donation = await Donation.create({
      paymentReference: `don_${randomUUID().replace(/-/g, "")}`,
      receiptToken: randomBytes(32).toString("hex"),
      amount: (amountMinorUnits / 100).toFixed(2),
      currency: "ETB",
      status: "pending",
      receiptChannels: channels,
      donorName: donorName.trim(),
      donorEmail: donorEmail?.trim().toLowerCase() || null,
      donorPhone: donorPhone?.trim() || null,
      fundraiserId: fundraiser?.id || null,
      designationType,
      designationId,
      designationName,
      paymentMode,
      paymentMethod: paymentMode === "direct" ? paymentMethod : null,
    });

    const publicApiUrl = process.env.PUBLIC_API_URL.replace(/\/+$/, "");
    const reason = `Donation: ${designationName}`;
    const notifyUrl = `${publicApiUrl}/api/payments/santimpay/callback`;

    try {
      if (paymentMode === "direct") {
        const providerResponse = await createSantimpaySdk().directPayment(
          donation.paymentReference,
          Number(donation.amount),
          reason,
          notifyUrl,
          donation.donorPhone,
          paymentMethod
        );
        const providerStatus = normalizeProviderStatus(providerResponse);
        if (providerStatus) {
          await applyVerifiedStatus(donation.id, providerResponse, providerStatus);
        }
        return res.status(201).json({
          donationId: donation.id,
          receiptToken: donation.receiptToken,
          paymentMode,
          paymentMethod,
          message: "Payment request sent. Approve it on your phone, then check the receipt page for confirmation.",
        });
      }

      const publicSiteUrl = process.env.PUBLIC_SITE_URL.replace(/\/+$/, "");
      const checkoutUrl = await createSantimpaySdk().generatePaymentUrl(
        donation.paymentReference,
        Number(donation.amount),
        reason,
        `${publicSiteUrl}/receipt/${donation.receiptToken}`,
        `${publicSiteUrl}/receipt/${donation.receiptToken}?status=failed`,
        notifyUrl,
        donation.donorPhone || "",
        `${publicSiteUrl}/receipt/${donation.receiptToken}?status=cancelled`
      );
      return res.status(201).json({
        donationId: donation.id,
        receiptToken: donation.receiptToken,
        checkoutUrl,
      });
    } catch (error) {
      await donation.update({ status: "checkout_failed" });
      console.error("SantimPay checkout initialization failed:", error?.message || String(error));
      return res.status(502).json({
        message: "SantimPay could not confirm the payment request. Check its status before trying again.",
        receiptToken: donation.receiptToken,
        paymentReference: donation.paymentReference,
      });
    }
  } catch (error) {
    console.error("Failed to create donation checkout:", error);
    return res.status(500).json({ message: "Unable to create the donation right now" });
  }
};

export const getDonationReceipt = async (req, res) => {
  try {
    const donation = await Donation.findOne({
      where: { receiptToken: req.params.receiptToken },
    });
    if (!donation) return res.status(404).json({ message: "Receipt not found" });

    return res.status(200).json({
      status: donation.status,
      paymentMode: donation.paymentMode,
      paymentMethod: donation.paymentMethod,
      paymentReference: donation.paymentReference,
      amount: donation.amount,
      currency: donation.currency,
      donorName: donation.donorName,
      designationName: donation.designationName,
      paidAt: donation.paidAt,
      receiptDeliveryRequested: Array.isArray(donation.receiptChannels) && donation.receiptChannels.length > 0,
      receiptDeliveryStatus: donation.receiptDeliveryStatus,
      organizationName: process.env.ORGANIZATION_NAME || "Charity",
      organizationLogoUrl: process.env.ORGANIZATION_LOGO_URL || null,
    });
  } catch (error) {
    console.error("Failed to load donation receipt:", error);
    return res.status(500).json({ message: "Failed to load donation receipt" });
  }
};

const applyVerifiedStatus = async (donationId, providerData, providerStatus) => {
  let becamePaid = false;
  let donation;

  await sequelize.transaction(async (transaction) => {
    donation = await Donation.findByPk(donationId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!donation) throw Object.assign(new Error("Donation not found"), { status: 404 });

    const updates = {
      providerStatus,
      providerTransactionId: providerData.txnId
        ? String(providerData.txnId)
        : providerData.santimPayTxnId
          ? String(providerData.santimPayTxnId)
          : donation.providerTransactionId,
    };

    if (providerStatus === "COMPLETED" && donation.status !== "paid") {
      updates.status = "paid";
      updates.paidAt = new Date();
      becamePaid = true;
    } else if (donation.status !== "paid" && providerStatus === "FAILED") {
      updates.status = "failed";
    } else if (donation.status !== "paid" && providerStatus === "CANCELLED") {
      updates.status = "cancelled";
    }

    await donation.update(updates, { transaction });
  });

  if (becamePaid) {
    try {
      const deliveryStatus = await sendDonationReceipts(donation, donation.designationName);
      await donation.update({ receiptDeliveryStatus: deliveryStatus });
    } catch (error) {
      await donation.update({ receiptDeliveryStatus: "failed" });
      const deliveryError = error instanceof AggregateError
        ? error.errors.map((item) => item.message).join("; ")
        : error.message;
      console.error(`Donation receipt delivery failed for ${donation.paymentReference}: ${deliveryError}`);
    }
  }

  return donation;
};

export const checkDonationStatus = async (req, res) => {
  let donation;
  try {
    donation = await Donation.findOne({ where: { receiptToken: req.params.receiptToken } });
  } catch (error) {
    console.error("Failed to load donation for status check:", error);
    return res.status(500).json({ message: "Failed to check payment status" });
  }
  if (!donation) return res.status(404).json({ message: "Receipt not found" });
  if (["paid", "failed", "cancelled"].includes(donation.status)) {
    return res.status(200).json({ status: donation.status });
  }

  const now = Date.now();
  if (donation.lastStatusCheckAt && now - new Date(donation.lastStatusCheckAt).getTime() < 30000) {
    return res.status(200).json({ status: donation.status });
  }

  const sdk = createSantimpaySdk();
  if (!sdk) return res.status(503).json({ message: "SantimPay merchant credentials are not configured" });

  try {
    await donation.update({ lastStatusCheckAt: new Date(now) });
    const result = await sdk.checkTransactionStatus(donation.paymentReference);
    const providerData = result?.data ?? result;
    const providerStatus = normalizeProviderStatus(providerData);

    if (!providerStatus) {
      return res.status(502).json({ message: "SantimPay returned no transaction status" });
    }
    if (providerData.id && String(providerData.id) !== donation.paymentReference) {
      return res.status(502).json({ message: "SantimPay returned a different transaction reference" });
    }
    const providerAmount = providerData.totalAmount ?? providerData.amount;
    if (providerAmount !== undefined && !amountsMatch(donation.amount, providerAmount)) {
      return res.status(502).json({ message: "SantimPay transaction amount does not match the donation" });
    }
    if (providerData.currency && providerData.currency !== "ETB") {
      return res.status(502).json({ message: "SantimPay transaction currency does not match the donation" });
    }

    const updatedDonation = await applyVerifiedStatus(donation.id, providerData, providerStatus);
    return res.status(200).json({ status: updatedDonation.status });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error("SantimPay transaction status check failed:", error?.message || String(error));
    return res.status(502).json({ message: "Unable to verify payment status with SantimPay" });
  }
};

export const resendDonationReceipt = async (req, res) => {
  let donation;
  try {
    donation = await Donation.findOne({ where: { receiptToken: req.params.receiptToken } });
  } catch (error) {
    console.error("Failed to load donation for receipt resend:", error);
    return res.status(500).json({ message: "Failed to resend donation receipt" });
  }
  if (!donation) return res.status(404).json({ message: "Receipt not found" });
  if (donation.status !== "paid") {
    return res.status(409).json({ message: "A receipt can only be sent for a confirmed payment" });
  }
  if (!Array.isArray(donation.receiptChannels) || donation.receiptChannels.length === 0) {
    return res.status(409).json({ message: "No message receipt was requested. You can print or save the receipt from this page." });
  }

  try {
    const deliveryStatus = await sendDonationReceipts(donation, donation.designationName);
    await donation.update({ receiptDeliveryStatus: deliveryStatus });
    return res.status(200).json({ message: "Receipt sent successfully" });
  } catch (error) {
    await donation.update({ receiptDeliveryStatus: "failed" });
    const deliveryError = error instanceof AggregateError
      ? error.errors.map((item) => item.message).join("; ")
      : error.message;
    console.error(`Donation receipt resend failed for ${donation.paymentReference}: ${deliveryError}`);
    return res.status(502).json({ message: "Unable to deliver the receipt. Please try again later." });
  }
};

const getVerifiedPayment = (req) => {
  const sdk = createSantimpaySdk();
  if (!sdk) throw new Error("SantimPay merchant credentials are not configured");
  return sdk.verifyCallbackRequest(req.headers, req.body);
};

export const handleSantimPayCallback = async (req, res) => {
  let payment;
  try {
    payment = getVerifiedPayment(req);
  } catch (error) {
    return res.status(401).json({ message: "Invalid payment notification" });
  }

  const reference = payment.thirdPartyId;
  const providerAmount = payment.totalAmount ?? payment.amount;
  const providerStatus = normalizeProviderStatus(payment);
  if (
    typeof reference !== "string" ||
    !providerStatus ||
    payment.currency !== "ETB" ||
    toMinorUnits(providerAmount) === null
  ) {
    return res.status(400).json({ message: "Payment notification is missing required transaction details" });
  }

  let donation;
  try {
    donation = await Donation.findOne({ where: { paymentReference: reference } });
    if (donation) {
      if (!amountsMatch(donation.amount, providerAmount)) {
        return res.status(400).json({ message: "Payment amount does not match donation" });
      }
      await applyVerifiedStatus(donation.id, payment, providerStatus);
      return res.sendStatus(200);
    }

    const payoutReference = payment.clientReference || reference;
    const payout = await Payout.findOne({ where: { paymentReference: payoutReference } });
    if (!payout) return res.status(404).json({ message: "Payment reference not found" });
    if (!amountsMatch(payout.amount, providerAmount)) {
      return res.status(400).json({ message: "Payout amount does not match recorded request" });
    }
    await applyVerifiedPayoutStatus(payout.id, payment, providerStatus);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error("Unable to process verified SantimPay notification:", error);
    return res.status(500).json({ message: "Unable to process payment notification" });
  }

  return res.sendStatus(200);
};
