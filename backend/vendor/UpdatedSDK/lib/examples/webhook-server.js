import http from "node:http";
import SantimpaySdk from "../lib/index.js";

// Minimal notifyUrl handler that only trusts callbacks signed by SantimPay.
//   node examples/webhook-server.js
// then point notifyUrl at http(s)://<your-host>:3000/santimpay/callback

const GATEWAY_MERCHANT_ID = process.env.SANTIMPAY_MERCHANT_ID || "9e2dab64-e2bb-4837-9b85-d855dd878d2b";
const PRIVATE_KEY_IN_PEM = process.env.SANTIMPAY_PRIVATE_KEY; // your merchant private key

// SantimPay's public key is built into the SDK; pass a 3rd argument only to override it.
const client = new SantimpaySdk(GATEWAY_MERCHANT_ID, PRIVATE_KEY_IN_PEM);

const server = http.createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/santimpay/callback") {
    res.writeHead(404).end();
    return;
  }

  let rawBody = "";
  req.on("data", (chunk) => (rawBody += chunk));
  req.on("end", () => {
    try {
      const payment = client.verifyCallbackRequest(req.headers, rawBody, { maxAge: "1h" });

      // Signature is valid and the body matches it — safe to act on.
      console.log(`Verified callback: txn ${payment.txnId} is ${payment.Status} (${payment.totalAmount} ${payment.currency})`);
      res.writeHead(200).end("ok");
    } catch (error) {
      console.warn("Rejected callback:", error.message);
      res.writeHead(401).end("invalid signature");
    }
  });
});

server.listen(3000, () => console.log("Listening on http://localhost:3000/santimpay/callback"));
