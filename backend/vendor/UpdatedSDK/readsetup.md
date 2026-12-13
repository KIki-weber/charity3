# Charity Donation Payment Setup

This guide describes how to connect a charity website to the SantimPay Node.js
SDK in this repository. It covers the donation data to store, starting a
checkout, receiving payment notifications, and the checks to complete before
launch.

## Important: confirm the test environment first

The SDK currently sends requests to SantimPay's production base URL. The
example's "Santim Test" label does not establish that it is connected to a
sandbox. Before testing payments, ask SantimPay for the test merchant
credentials and the correct sandbox endpoint. Do not use the example
credentials or initiate a real payment while expecting a sandbox transaction.

## 1. Prerequisites

- A Node.js backend (Node.js 16 or newer) that can make outbound HTTPS requests.
- A SantimPay merchant account and the correct credentials for the environment
  you are using.
- Public HTTPS URLs for the donor-facing site and the backend notification
  endpoint. A webhook on `localhost` is not reachable by SantimPay.
- A database for donation and payment records.

The SDK is an ES module. Keep the merchant private key on the server, such as
in a secret manager or an environment variable. Never put it in frontend
JavaScript, a mobile app, source control, or client-visible API responses.

## 2. Install the SDK

The SDK is included in this repository as `UpdatedSDK/` and the backend uses
that local package. From the repository root, install the backend dependencies:

```bash
cd backend
npm install
```

In the charity backend, import it using ES module syntax:

```js
import SantimpaySdk from "santimpay-wallet-sdk";
```

If you later publish the SDK, install it by the published package name instead.

## 3. Configure the backend

Provide the merchant credentials and public URLs to the backend through
environment configuration. These are example variable names; configure them
in your deployment environment and do not commit real values:

```text
SANTIMPAY_MERCHANT_ID=your-merchant-id
SANTIMPAY_PRIVATE_KEY_PATH=/absolute/path/to/merchant-private-key.pem
SANTIMPAY_PUBLIC_KEY_PATH=/absolute/path/to/santimpay-callback-public-key.pem
PUBLIC_SITE_URL=https://donate.example.org
PUBLIC_API_URL=https://api.example.org
ORGANIZATION_NAME=Peace & Love Development Organization
ORGANIZATION_LOGO_URL=https://donate.example.org/logo.png
RESEND_API_KEY=your-resend-api-key
RESEND_FROM_EMAIL=donations@example.org
WHATSAPP_ACCESS_TOKEN=your-whatsapp-cloud-api-token
WHATSAPP_PHONE_NUMBER_ID=your-whatsapp-phone-number-id
WHATSAPP_GRAPH_API_VERSION=your-current-supported-version
WHATSAPP_RECEIPT_TEMPLATE_NAME=approved_receipt_template_name
WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE=en
SANTIMPAY_DIRECT_PAYMENT_METHODS=Telebirr
SANTIMPAY_PAYOUT_METHODS=Telebirr,Cbe Birr,Mpesa,Commercial Bank of Ethiopia
```

`PUBLIC_API_URL` is the public API origin. The callback route is
`/api/payments/santimpay/callback`. Configure real secrets only in your local
environment or deployment secret store, never in source control.
Set either `SANTIMPAY_PRIVATE_KEY` (PEM content, with newlines escaped as `\n`)
or `SANTIMPAY_PRIVATE_KEY_PATH` (path to the PEM file). The private key is
required to sign API requests. The callback public key is optional because the
SDK includes SantimPay's default key; set either `SANTIMPAY_PUBLIC_KEY` (PEM
content) or `SANTIMPAY_PUBLIC_KEY_PATH` only if SantimPay provided a different
callback key. These are SantimPay keys and must not be used as MySQL
authentication keys.
The charity Donate page does not collect donor email; it always provides an
on-page receipt and offers WhatsApp delivery. Configure the Resend variables
only if another client explicitly requests email receipts.

The current app routes are:

- `POST /api/payments/donations` creates a pending donation and returns a hosted
  checkout URL, or submits a direct C2B request when `paymentMode` is `direct`.
- `POST /api/payments/santimpay/callback` verifies signed notifications and
  updates donation status.
- `GET /api/payments/receipts/:receiptToken` returns a donor-safe receipt view.
- `POST /api/payments/receipts/:receiptToken/check-status` uses the SDK's
  transaction-status method to reconcile a delayed callback.
- `POST /api/payments/receipts/:receiptToken/resend` retries the receipt delivery
  for a confirmed donation.
- `GET /api/fundraising-challenges` lists approved campaigns.
- `POST /api/fundraising-challenges` submits a campaign for admin review.
- `/api/admin/payments/payouts` exposes B2C payout operations behind admin
  authentication.

Email receipts use Resend. WhatsApp receipts use an approved WhatsApp Cloud API
template and link to the branded receipt page. Configure the approved template
with body placeholders for amount, currency, donation destination, and receipt
URL. Set `ORGANIZATION_LOGO_URL` to a public HTTPS image for branding.

Community fundraiser submissions remain private until an admin approves them
from **Admin dashboard → Fundraisers**. Donation redirects are not proof of
payment; only the verified callback changes a donation to paid.

The public Donate page supports hosted checkout and direct C2B phone approval.
Hosted checkout calls the SDK's `generatePaymentUrl()` method, which posts the
documented payload to SantimPay's `initiate-payment` endpoint. Direct payment
uses the SDK's `directPayment()` method. Keep both calls on the backend so
merchant keys are never sent to the browser.
Payout method names must match the merchant's SantimPay-enabled partner names.
The SDK provides the payout transfer call but no partner-list helper; do not
expose payouts to donors. A payout is a new transfer and is not a reversal of a
completed donation.

Create one SDK client in the backend:

```js
import SantimpaySdk from "santimpay-wallet-sdk";

const client = new SantimpaySdk(
  process.env.SANTIMPAY_MERCHANT_ID,
  process.env.SANTIMPAY_PRIVATE_KEY
);
```

The SDK includes SantimPay's callback public key by default. Only provide a
third constructor argument if SantimPay tells you to use a different key.

## 4. Decide what donation data to store

Create a donation record before requesting a checkout URL. Use your database's
appropriate types and constraints.

| Field | Required? | Purpose |
| --- | --- | --- |
| `id` | Yes | Internal, unique donation record ID. |
| `paymentReference` | Yes | Unique merchant reference sent to SantimPay as the SDK's `id`. Keep it unique for each payment attempt. |
| `amount` | Yes | Amount in ETB, validated and calculated by the backend. Store as a fixed-precision decimal or integer minor units according to the amount rules confirmed with SantimPay; avoid floating-point arithmetic. |
| `currency` | Yes | `ETB` for this gateway flow. |
| `status` | Yes | Start as `pending`; update only after a verified provider notification or server-side status check. |
| `campaignId` | Recommended | Campaign or fund the donor selected. Validate it on the backend. |
| `donorId` | Optional | Link to a logged-in donor, if applicable. |
| `donorName` | Optional | Collect only if needed by the charity. |
| `donorEmail` | Optional | Useful for receipts if the donor provides consent. |
| `donorPhone` | Optional | Needed only if your flow requires a phone number or you want to prefill it. |
| `paymentMethod` | Optional | Store if the flow lets the donor choose a method. |
| `providerTransactionId` | Optional | Provider transaction ID such as the callback's `txnId`, once verified. |
| `providerStatus` | Optional | Preserve the provider status for support and reconciliation. |
| `createdAt`, `updatedAt`, `paidAt` | Recommended | Track creation, changes, and confirmed payment time. |

Use a unique database constraint for `paymentReference`. Avoid collecting
unnecessary personal data. Do not store private keys, signed tokens, or other
credentials with donation records.

Suggested internal statuses:

- `pending`: created but not confirmed paid.
- `paid`: a verified callback or server-side check confirms completion.
- `failed` or `cancelled`: use only when the provider's verified status confirms
  that outcome.
- `needs_review`: optional state for ambiguous errors or records requiring
  reconciliation.

Keep the provider status as well as your internal status. Do not assume every
possible provider status name; confirm the status values with SantimPay and
map them deliberately.

## 5. Start a donation checkout

Expose a backend endpoint such as `POST /api/donations`. The frontend should
send only the donor's selection (for example, campaign and amount); the backend
must validate the campaign and amount, apply any minimum/maximum rules, and
create the donation record. Never trust a client-supplied "paid" status or
merchant reference.

After saving a pending record, call `generatePaymentUrl`:

```js
const checkoutUrl = await client.generatePaymentUrl(
  donation.paymentReference, // unique reference saved in your database
  donation.amount,           // validated amount in ETB
  "Charity donation",
  `${process.env.PUBLIC_SITE_URL}/donations/${donation.id}/success`,
  `${process.env.PUBLIC_SITE_URL}/donations/${donation.id}/failure`,
  `${process.env.PUBLIC_API_URL}/webhooks/santimpay`,
  donation.donorPhone || "",
  `${process.env.PUBLIC_SITE_URL}/donations/${donation.id}/cancel`
);
```

Return the checkout URL and your internal donation ID to the frontend, then
redirect the donor to the checkout URL. Do not return credentials or private
key material.

If the SDK call fails, record enough operational detail to investigate without
logging secrets. A network failure can be ambiguous: before retrying with a new
payment reference, check the original reference's transaction status where
possible. Avoid creating multiple active payment attempts for one donation
without a defined reconciliation policy.

## 6. Receive and verify the payment notification

Configure the exact HTTPS callback URL passed as `notifyUrl` in the gateway
request. SantimPay must be able to reach it from the public internet.

For an Express backend, ensure JSON parsing is enabled before the route and
verify the signature before changing a donation:

```js
app.use(express.json());

app.post("/webhooks/santimpay", async (req, res) => {
  let payment;
  try {
    payment = client.verifyCallbackRequest(req.headers, req.body);
  } catch (error) {
    return res.sendStatus(401);
  }

  // Use the verified merchant reference to find the pending donation.
  // Check the expected merchant, amount, and currency against your record.
  // Apply the verified status in a database transaction.
  // Make duplicate notifications safe to process.
  //
  // Only mark the donation paid when the verified provider status is
  // "COMPLETED". Do not fulfill a donation based only on the redirect URL.

  return res.sendStatus(200);
});
```

Complete the marked database logic using your charity application's database.
Use the reference field actually present in the verified callback (the SDK
documentation describes `thirdPartyId` as your ID) and verify it maps to the
donation you expect. Compare the verified amount and currency to the saved
record. Do not accept an unverified request body as proof of payment.

Make processing idempotent: if the same valid callback arrives again, do not
create a second donation or apply fulfillment twice. Log rejected callbacks
without logging private keys or full signed tokens.

The SDK supports an optional callback token age limit. Use it only after
choosing a window suitable for your callback delivery and retry behavior; an
overly short limit can reject legitimate delayed notifications.

## 7. Handle donor redirects and show payment status

The success, failure, and cancel URLs are for user experience. They are not
proof that a payment succeeded. On return:

1. Show a processing or confirmation page.
2. Ask your backend for the donation's status using the internal donation ID.
3. Show a receipt/confirmation only after the backend has verified completion.
4. If the callback has not arrived yet, keep the donation pending and check
   status with the backend rather than trusting URL parameters.

Do not expose another donor's donation details. Authorize status lookups using
the logged-in donor or an unguessable, appropriately scoped receipt token.

## 8. Test before production

After SantimPay confirms the sandbox endpoint and credentials, test:

- A successful payment and the verified callback.
- Failed, cancelled, and delayed payment outcomes.
- Invalid signatures and mismatched body fields.
- Wrong merchant, amount, currency, or unknown payment reference.
- Duplicate callbacks and callback retries.
- A user closing the browser before returning to the site.
- A timeout or network error while creating a checkout.
- Status reconciliation when a callback is delayed or unavailable.

Confirm that the charity's database changes only for the correct verified
payment and that a donation is never marked paid from a browser redirect alone.

## 9. Production checklist

- SantimPay has confirmed production merchant credentials and production
  endpoint details.
- HTTPS is enabled for the site, API, and notification URL.
- Production secrets are configured in the hosting provider's secret store.
- Donation references are unique, and writes/status transitions are
  idempotent.
- Amount, currency, campaign, merchant, and callback signature are validated.
- Callback failures and payment reconciliation are monitored.
- Receipts and donor data are handled according to the charity's privacy and
  retention requirements.

## SDK reference

See the repository's `README.md` for method signatures, callback verification,
and transaction status lookup. The SDK's `examples/webhook-server.js` shows a
minimal notification server; adapt it to the charity's database and framework
before deployment.
