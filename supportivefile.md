# Charity Payment Setup: What We Need to Do

This is the charity's internal checklist for enabling the website's SantimPay
donation flow. Use [setupleft.md](./setupleft.md) as the request to send to
SantimPay. Do not put passwords, private keys, or access tokens in either file.

## 1. Prepare organization and hosting details

- Confirm the charity's legal name and collect its registration/KYC documents.
- Arrange the charity settlement account and identify the authorized account
  representative.
- Deploy the website and backend on domains controlled by the charity.
- Set up DNS and HTTPS certificates for both public hosts.
- Configure the reverse proxy so the public API origin routes `/api/*` to the
  backend. Do not use `localhost` as the provider callback host.

## 2. Get the SantimPay answers

Send [setupleft.md](./setupleft.md) to SantimPay using an official contact or
merchant portal. Wait for confirmation of:

- Production merchant ID and secure signing-key setup.
- Exact merchant-enabled method names for hosted C2B, direct C2B, and any B2C
  payout methods.
- Production callback verification key and signature details.
- Fees, transaction limits, settlement, phone format, and supported currencies.
- Whether donors outside Ethiopia can pay, and how international currency is
  presented, charged, and settled.
- Separate sandbox credentials and the confirmed sandbox API base URL.

The site https://hulusport.com does not determine the methods enabled for this
charity's SantimPay merchant account. Do not copy another merchant's method
names or assume that a method is available.

## 3. Configure the backend securely

Set these values in the backend deployment environment or secret manager:

```env
SANTIMPAY_MERCHANT_ID=<production merchant ID>
SANTIMPAY_PRIVATE_KEY=<production ES256 private key PEM>
PUBLIC_API_URL=https://<charity API domain>
PUBLIC_SITE_URL=https://<charity website domain>
SANTIMPAY_DIRECT_PAYMENT_METHODS=<exact enabled direct C2B names>
SANTIMPAY_PAYOUT_METHODS=<exact enabled B2C names, if payouts are enabled>
```

- `PUBLIC_API_URL` is the public backend origin, without `/api`; the callback
  path appended by the app is `/api/payments/santimpay/callback`.
- `PUBLIC_SITE_URL` is the website origin used for checkout redirects and
  receipts.
- The method lists must use the exact names SantimPay confirms for this
  merchant. The SDK does not discover payment methods automatically. If the
  direct-method variable is absent, the backend currently falls back to
  Telebirr only.
- Keep the private key on the server. Never add it to frontend configuration,
  commit it, or send it in chat.
- The donation form no longer asks for email. Receipts are available on the
  confirmation page. WhatsApp is optional and needs the WhatsApp Business API
  token, phone-number ID, API version, and an approved receipt template.

The current SDK defaults to SantimPay production. Do not use production
credentials for a sandbox test. If SantimPay provides a different sandbox
base URL, the SDK/backend must be configured to use that URL before sandbox
testing.

## 4. Check currency support before enabling international donations

The current application stores donation amounts in ETB and verifies that
provider callbacks report `ETB`. Before offering international donors a payment
option, confirm with SantimPay whether those transactions are charged and
reported in ETB. If any method returns another currency, pause that method
until the application is updated to validate and store that currency and its
conversion/settlement details.

Do not simply change the displayed currency: payment payloads, callback
validation, receipt generation, status reconciliation, reporting, and
fundraiser totals must all agree on the transaction currency.

## 5. Test before production

Use the provider-confirmed sandbox endpoint and test credentials to verify:

1. Hosted checkout creates a URL and success/failure/cancel redirects return to
   the charity site.
2. Direct payment uses an enabled method and the accepted phone-number format.
3. Signed callbacks are verified and duplicate notifications do not duplicate
   donations.
4. Only a provider-confirmed successful transaction is marked paid.
5. Amount, currency, transaction reference, failure, cancellation, and
   status-check handling work as expected.
6. Receipts show the provider-confirmed status; WhatsApp works only if enabled.
7. Payouts, if enabled, are tested separately as outgoing transfers and remain
   admin-only.

The production initiation endpoint can create a real checkout or wallet
request. Do not test it until the exact method and amount are approved and the
person receiving the prompt is ready.

## 6. Deploy carefully

- Back up the database before deploying the nullable donor-email schema update.
  The backend startup needs permission to alter the donations table.
- Deploy the local `UpdatedSDK/` dependency with the backend.
- Configure the callback URL in SantimPay's merchant settings and verify the
  production HTTPS endpoint is reachable from outside the charity network.
- Keep production secrets in the hosting provider's secret manager.
- After sandbox sign-off, enable production credentials and methods, then make
  one explicitly approved low-value live test and verify the callback and
  receipt before announcing donations are live.

## Current known blockers

- SantimPay production merchant credentials and exact enabled method names must
  be confirmed and configured.
- The charity must provide its own public HTTPS site and API domains.
- International payments are not confirmed by the provider, and the current
  application is ETB-only.
