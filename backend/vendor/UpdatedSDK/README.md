# SantimPay Gateway SDK (Node.js)

Node.js SDK for the [SantimPay](https://santimpay.com) payment gateway. It signs every request with your merchant key and lets you:

- create a hosted checkout URL
- charge a customer directly (e.g. Telebirr)
- pay out to a customer (B2C)
- check a transaction's status
- verify the signed callbacks SantimPay sends to your `notifyUrl`

All requests go to `https://services.santimpay.com/api/v1/gateway`.

## Install

```bash
npm install santimpay-wallet-sdk
```

Requires Node.js 16+. The package is ESM (`import`).

## Quick start

```js
import SantimpaySdk from "santimpay-wallet-sdk";

const client = new SantimpaySdk(MERCHANT_ID, PRIVATE_KEY_IN_PEM);

const url = await client.generatePaymentUrl(
  "order-1001",              // your own unique id for this payment
  100,                       // amount (ETB)
  "Payment for order 1001",  // reason
  "https://shop.example/success",
  "https://shop.example/failure",
  "https://shop.example/santimpay/callback", // notifyUrl
);
// redirect the customer to `url`
```

`examples/example.js` is a runnable version using SantimPay's test merchant.

**Environment note:** SDK 2.x always sends requests to the production API URL
shown above. A test merchant ID or an example labeled "test" does not make the
SDK use a sandbox. Obtain the correct sandbox endpoint and credentials from
SantimPay before testing transactions.

## Constructor

```js
new SantimpaySdk(merchantId, privateKey, publicKey?)
```

| Argument | Description |
| --- | --- |
| `merchantId` | Your SantimPay merchant ID. |
| `privateKey` | Your merchant EC (P-256) private key in PEM format, used to sign requests. |
| `publicKey` | Optional. SantimPay's public key for verifying callbacks. Built in (`SANTIMPAY_PUBLIC_KEY`); pass this only to override it. |

## Methods

All request methods are `async`. On failure they throw the error body returned by SantimPay, or an `Error` for network problems.

### `generatePaymentUrl(id, amount, paymentReason, successRedirectUrl, failureRedirectUrl, notifyUrl, phoneNumber?, cancelRedirectUrl?)`
Starts a payment and resolves to the hosted checkout URL to redirect the customer to. `phoneNumber` (e.g. `"+2519XXXXXXXX"`) pre-fills the customer's number.

### `directPayment(id, amount, paymentReason, notifyUrl, phoneNumber, paymentMethod)`
Charges the customer directly without the hosted page. `paymentMethod` is e.g. `"Telebirr"`. Resolves to SantimPay's response.

### `sendToCustomer(id, amount, paymentReason, phoneNumber, paymentMethod, notifyUrl)`
Pays out (B2C) from your merchant balance to the customer's `phoneNumber` via `paymentMethod`. Resolves to SantimPay's response.

### `checkTransactionStatus(id)`
Fetches the transaction you created with `id`. The details are in `result.data`:

```js
const { data } = await client.checkTransactionStatus("order-1001");
console.log(data.Status, data.totalAmount, data.currency); // "COMPLETED" "100" "ETB"
```

### `verifyCallbackRequest(headers, body, options?)` / `verifyCallback(signedToken, body?, options?)`
Verify a callback sent to your `notifyUrl`. See below.

## Verifying callbacks (notifyUrl)

When a transaction changes state, SantimPay POSTs it to your `notifyUrl` as JSON. The request carries a `signed-token` header: an ES256 JWT signed by SantimPay whose payload holds every body field plus `iat` and `iss`. **Never trust the body without verifying it.** Anyone who knows your notify URL could otherwise fake a "payment completed".

```js
// Express, with app.use(express.json())
app.post("/santimpay/callback", (req, res) => {
  try {
    const payment = client.verifyCallbackRequest(req.headers, req.body, { maxAge: "1h" });
    if (payment.Status === "COMPLETED") {
      // fulfil the order for payment.thirdPartyId (your id) / payment.txnId
    }
    res.sendStatus(200);
  } catch (err) {
    res.sendStatus(401); // forged, tampered, expired or unsigned
  }
});
```

`verifyCallbackRequest` reads the `signed-token` header (case-insensitive) and calls `verifyCallback`, which:

1. checks the ES256 signature against SantimPay's public key (other algorithms are rejected)
2. checks every field in the body matches the signed payload
3. checks `merId` is your merchant ID
4. optionally rejects tokens older than `options.maxAge` (e.g. `"1h"`)

It returns the verified payload, or throws. `examples/webhook-server.js` is a runnable server using plain `node:http`.

## Exports

```js
import SantimpaySdk, { SANTIMPAY_PUBLIC_KEY, CALLBACK_SIGNATURE_HEADER, PRODUCTION_BASE_URL } from "santimpay-wallet-sdk";
```

## Upgrading from 1.x

The `testBed` constructor argument was removed; the SDK always uses production. The third argument is now the optional SantimPay `publicKey`. A boolean passed there (old `testBed` code) is ignored.

## Development

```bash
npm install
npm run build   # compiles src/ to lib/ (also runs automatically before npm publish)
```
