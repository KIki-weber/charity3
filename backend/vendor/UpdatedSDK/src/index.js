import axios from "axios"
import { signES256, verifyES256 } from "./utils/cryptography.js"

import {
  PRODUCTION_BASE_URL,
  CALLBACK_SIGNATURE_HEADER,
  SANTIMPAY_PUBLIC_KEY,
  REQUEST_HEADERS,
} from "./utils/constants.js"

export class SantimpaySdk {
  constructor(merchantId, privateKey, publicKey = undefined) {
    this.privateKey = privateKey;
    this.merchantId = merchantId;
    // SantimPay public key used to verify notifyUrl callbacks.
    // A boolean here is a leftover `testBed` flag from older versions — ignore it.
    this.publicKey = (typeof publicKey === "boolean" ? undefined : publicKey) || SANTIMPAY_PUBLIC_KEY;

    this.baseUrl = PRODUCTION_BASE_URL;
  }

  generateSignedTokenForInitiatePayment(amount, paymentReason) {
    const time = Math.floor(Date.now() / 1000);

    const payload = {
      amount,
      paymentReason,
      merchantId: this.merchantId,
      generated: time,
    }

    return signES256(payload, this.privateKey);
  }

  generateSignedTokenForDirectPayment(amount, paymentReason, paymentMethod, phoneNumber) {
    const time = Math.floor(Date.now() / 1000);

    const payload = {
      amount,
      paymentReason,
      paymentMethod,
      phoneNumber,
      merchantId: this.merchantId,
      generated: time,
    }

    return signES256(payload, this.privateKey);
  }

  generateSignedTokenForDirectPaymentOrB2C(amount, paymentReason, paymentMethod, phoneNumber) {
    const time = Math.floor(Date.now() / 1000);

    const payload = {
      amount,
      paymentReason,
      paymentMethod,
      phoneNumber,
      merchantId: this.merchantId,
      generated: time,
    }

    return signES256(payload, this.privateKey);
  }

  generateSignedTokenForGetTransaction(id) {
    const time = Math.floor(Date.now() / 1000);

    const payload = {
      id,
      merId: this.merchantId,
      generated: time,
    }

    return signES256(payload, this.privateKey);
  }

  // Sends a POST to the gateway with the standard SDK headers.
  // Throws SantimPay's error body when the API returns one.
  async post(path, payload, failureMessage) {
    try {
      const response = await axios.post(`${this.baseUrl}${path}`, payload, {
        headers: REQUEST_HEADERS,
      });

      if (response.status === 200) {
        return response.data;
      }
      throw new Error(failureMessage);
    } catch (error) {
      if (error.response && error.response.data) {
        throw error.response.data;
      }
      throw error;
    }
  }

  async generatePaymentUrl(id, amount, paymentReason, successRedirectUrl, failureRedirectUrl, notifyUrl, phoneNumber = "", cancelRedirectUrl = "") {
    const payload = {
      id,
      amount,
      reason: paymentReason,
      merchantId: this.merchantId,
      signedToken: this.generateSignedTokenForInitiatePayment(amount, paymentReason),
      successRedirectUrl,
      failureRedirectUrl,
      notifyUrl,
      cancelRedirectUrl,
    }

    if (phoneNumber && phoneNumber.length > 0) {
      payload.phoneNumber = phoneNumber
    }

    const data = await this.post("/initiate-payment", payload, "Failed to initiate payment");
    return data.url;
  }

  async directPayment(id, amount, paymentReason, notifyUrl, phoneNumber, paymentMethod) {
    const payload = {
      id,
      amount,
      reason: paymentReason,
      merchantId: this.merchantId,
      signedToken: this.generateSignedTokenForDirectPayment(amount, paymentReason, paymentMethod, phoneNumber),
      phoneNumber,
      paymentMethod,
      notifyUrl,
    }

    return this.post("/direct-payment", payload, "Failed to initiate direct payment");
  }

  async sendToCustomer(id, amount, paymentReason, phoneNumber, paymentMethod, notifyUrl) {
    const payload = {
      id,
      clientReference: id,
      amount,
      reason: paymentReason,
      merchantId: this.merchantId,
      signedToken: this.generateSignedTokenForDirectPaymentOrB2C(amount, paymentReason, paymentMethod, phoneNumber),
      receiverAccountNumber: phoneNumber,
      notifyUrl,
      paymentMethod,
    };

    return this.post("/payout-transfer", payload, "Failed to initiate B2C");
  }

  async checkTransactionStatus(id) {
    const payload = {
      id,
      merchantId: this.merchantId,
      signedToken: this.generateSignedTokenForGetTransaction(id),
      fullParams: true,
    };

    return this.post("/fetch-transaction-status", payload, "Failed to fetch transaction status");
  }

  /**
   * Verifies a callback SantimPay sent to your notifyUrl.
   *
   * @param {string} signedToken value of the "signed-token" request header
   * @param {object} [body] parsed JSON body; if given, every field must match the signed payload
   * @param {object} [options] { maxAge } e.g. "10m" — reject tokens whose iat is older than this
   * @returns {object} the verified payload (callback fields plus iat / iss)
   * @throws if the token is missing, the signature is invalid, or the body was tampered with
   */
  verifyCallback(signedToken, body = undefined, options = {}) {
    if (!this.publicKey) {
      throw new Error("No SantimPay public key configured: pass it as the 3rd SantimpaySdk constructor argument");
    }
    if (!signedToken || typeof signedToken !== "string") {
      throw new Error("Missing callback signature");
    }

    const payload = verifyES256(signedToken, this.publicKey, options);

    if (body !== undefined && body !== null) {
      const parsedBody = typeof body === "string" ? JSON.parse(body) : body;
      const mismatched = Object.keys(parsedBody).filter(
        (key) => JSON.stringify(parsedBody[key]) !== JSON.stringify(payload[key])
      );
      if (mismatched.length > 0) {
        throw new Error(`Callback body does not match signed token (fields: ${mismatched.join(", ")})`);
      }
    }

    if (payload.merId && payload.merId !== this.merchantId) {
      throw new Error("Callback is for a different merchant");
    }

    return payload;
  }

  /**
   * Convenience wrapper: reads the "signed-token" header and verifies the callback.
   *
   * @param {object} headers request headers (Node/Express style; names matched case-insensitively)
   * @param {object|string} body parsed JSON body or raw JSON string
   * @param {object} [options] see verifyCallback
   */
  verifyCallbackRequest(headers, body, options = {}) {
    let signedToken;
    for (const [name, value] of Object.entries(headers || {})) {
      if (name.toLowerCase() === CALLBACK_SIGNATURE_HEADER) {
        signedToken = Array.isArray(value) ? value[0] : value;
        break;
      }
    }
    return this.verifyCallback(signedToken, body, options);
  }
}

export {
  PRODUCTION_BASE_URL,
  CALLBACK_SIGNATURE_HEADER,
  SANTIMPAY_PUBLIC_KEY,
} from "./utils/constants.js"

export default SantimpaySdk;
