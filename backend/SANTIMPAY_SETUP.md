# SantimPay setup

## SDK and credentials

The backend installs the SDK from `backend/vendor/UpdatedSDK` using the
`file:vendor/UpdatedSDK` dependency in `package.json`. Ensure this directory is
present in each deployment before running `npm install` from `backend`.

Configure these values in the backend environment or a secret manager:

```text
SANTIMPAY_MERCHANT_ID=<merchant ID>
SANTIMPAY_PRIVATE_KEY_PATH=<path to merchant private-key PEM>
PUBLIC_SITE_URL=https://<public donation site>
PUBLIC_API_URL=https://<public API host>
```

For initial testing, use the test merchant ID and matching private key from
`vendor/UpdatedSDK/examples/example.js`. Store the private key in a server-side
PEM file; never put it in frontend code or source control. Test payments are
real charges, not sandbox transactions, so use 5 ETB. The SDK always uses
`https://services.santimpay.com/api/v1/gateway`; there is no sandbox setting.
The same backend configuration works for production after replacing the test
merchant ID and private key with the production credentials issued after the
agreement is signed. Contact `@spintegration` for the merchant credentials and
dashboard.

The SDK signs requests with the merchant private key using ES256. Its built-in
SantimPay public key verifies callbacks. Set `SANTIMPAY_PUBLIC_KEY_PATH` only
if SantimPay provides a different callback-verification key. Merchant and
callback keys are separate from MySQL keys.

## Donations and endpoints

All donations use the hosted checkout. The donor chooses an available wallet,
bank, or card there; the application does not send direct phone-prompt
donations. Transactions are in ETB only. SantimPay says Visa and Mastercard
can be offered to international donors, but confirm acceptance of
non-Ethiopian-issued cards for this merchant account before advertising it.
Settlement is described as within 48 hours after the transaction day, or
within one day on request. Fees are approximately 1% plus the selected
bank/wallet channel fee; exact charges and international-card conversion fees
must be confirmed in the agreement.

The SDK maps these methods to POST requests at the gateway base URL:

| SDK method | Gateway endpoint | Use in this project |
| --- | --- | --- |
| `generatePaymentUrl()` | `/initiate-payment` | Used for every donation |
| `directPayment()` | `/direct-payment` | Not used for donations |
| `checkTransactionStatus()` | `/fetch-transaction-status` | Used to reconcile pending donations |

## Callbacks and status

Set `PUBLIC_API_URL` to a public HTTPS origin so SantimPay can reach:

```text
POST /api/payments/santimpay/callback
```

The backend verifies the `signed-token` header with the SDK's
`verifyCallbackRequest(req.headers, req.body)` before updating a donation. A
verified `COMPLETED` status marks the donation paid. SantimPay sends callbacks
once and does not retry. If a callback is missed, the receipt page can query
the gateway through:

```text
POST /api/payments/receipts/:receiptToken/check-status
```

The browser redirect is not proof of payment; show a paid receipt only after
the backend confirms status using a verified callback or status lookup.

For integration support, contact `@spintegration`, `contact@santimpay.com`, or
the SantimPay call center at `9360`. SantimPay will provide the charity
registration document list; confirm foreign-donation requirements with the
relevant regulators.
