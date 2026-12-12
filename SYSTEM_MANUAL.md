# Charity Payment and Fundraising System Manual

This manual explains how a donor makes a payment, how community fundraising
pages are reviewed, and what an administrator must configure before enabling
SantimPay and receipt delivery.

## What is included

- One-time donations to the organization, an active program/project, or an
  approved fundraising challenge.
- Suggested ETB amounts and a custom amount.
- A 10,000,000 ETB maximum for an individual donation or fundraiser goal.
- Donor name, email, optional international-format phone, and receipt channel
  selection.
- SantimPay hosted checkout and signed server-to-server payment confirmation.
- Direct C2B payment requests that donors approve on their phone.
- Admin-only B2C payouts. These send a new transfer and do not reverse a donation.
- A private-token receipt page with organization branding and print/save support.
- Email delivery through Resend and WhatsApp delivery through WhatsApp Cloud API.
- Public fundraiser submissions held for admin review before publication.

## SantimPay transaction modes

1. **Hosted C2B checkout:** the Donate page submits donation details to the
   charity backend. The backend calls the SDK's `generatePaymentUrl()`, which
   submits to SantimPay's `initiate-payment` endpoint and returns a checkout
   URL. The donor completes payment on SantimPay's hosted page.
2. **Direct C2B payment:** the backend calls the SDK's `directPayment()` method
   with the selected method and `+251` phone number. The donor approves the
   request on the phone and then checks the receipt status.
3. **B2C payout:** an authenticated admin uses the dashboard to call the SDK's
   `sendToCustomer()` method. This sends funds out and is not a reversal of a
   completed donor payment.

The browser never calls the gateway with merchant credentials. The backend
uses the SDK to create signed requests and verify signed callbacks.

## Donor process

1. Open **Donate** and select organization support, an active program/project,
   or an approved fundraiser.
2. Select a suggested ETB amount or enter a custom amount. The backend checks
   the amount and destination; browser-submitted payment status is never
   trusted.
3. Enter a name. An Ethiopian phone number in `+251` format is required for
   direct payment or optional WhatsApp receipt delivery.
4. Choose WhatsApp if you want the receipt sent there. No email address is
   collected; the confirmation page always provides a viewable and printable
   receipt.
5. Continue to hosted checkout, or choose direct payment and approve the request
   on the phone number provided. Payment credentials never enter the browser.
6. After checkout or phone approval, the receipt page displays the
   provider-confirmed result.
   It polls for up to three minutes; the donor can also request a status check
   using the SDK's transaction-status method. A success URL alone does not mean
   the payment succeeded.
7. Once the signed provider callback or SDK status check confirms payment, the
   receipt is marked paid. WhatsApp is notified only if selected; otherwise the
   donor uses the confirmation page.
8. If WhatsApp delivery is temporarily unavailable, use **Send receipt again**
   from the paid receipt page after the provider configuration is restored.

## Community fundraiser process

1. A requester submits a title, beneficiary, story/use of funds, ETB goal, and
   contact details from the Donate page.
2. The system stores the submission as `pending_review`; it is not publicly
   visible and cannot receive donations yet.
3. An admin signs in and opens **Fundraisers** in the admin dashboard.
4. The admin checks the story and contact details, then approves it for
   publication or rejects it. Only published challenges appear in the public
   donation form.
5. Paid donations appear in the fundraiser's raised total. Pending or failed
   payments are not counted.

## Admin and deployment setup

The SDK is located at `UpdatedSDK/` and is a local backend dependency. From the
repository root:

```powershell
cd backend
npm install
```

Configure these values in the backend environment or deployment secret store.
Do not commit real credentials:

```text
SANTIMPAY_MERCHANT_ID=
SANTIMPAY_PRIVATE_KEY=
PUBLIC_SITE_URL=https://your-public-site.example
PUBLIC_API_URL=https://your-public-api.example
ORGANIZATION_NAME=Peace & Love Development Organization
ORGANIZATION_LOGO_URL=https://your-public-site.example/logo.png
RESEND_API_KEY=
RESEND_FROM_EMAIL=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_GRAPH_API_VERSION=your-current-supported-version
WHATSAPP_RECEIPT_TEMPLATE_NAME=your-approved-receipt-template
WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE=en
SANTIMPAY_DIRECT_PAYMENT_METHODS=Telebirr
SANTIMPAY_PAYOUT_METHODS=Telebirr,Cbe Birr,Mpesa,Commercial Bank of Ethiopia
```

- Ask SantimPay to confirm sandbox credentials and the sandbox API endpoint.
  The checked-in SDK currently targets the production URL; its example
  credentials or a test label do not make a payment a sandbox transaction.
- `PUBLIC_API_URL` must be reachable over HTTPS by SantimPay. Register
  `/api/payments/santimpay/callback` as the callback URL.
- The backend validates the signed callback, merchant, amount, and ETB currency.
  Duplicate callbacks are safe; redirects are not trusted as payment proof.
- The status-check operation calls the SDK's `checkTransactionStatus()` method
  and is throttled per receipt token to avoid unnecessary gateway requests.
- Email delivery requires a verified sending domain and Resend configuration.
  The Donate page does not collect email or request email receipts; these
  settings are only needed if another API client requests an email receipt.
- WhatsApp delivery requires an active WhatsApp Business Cloud API sender and
  an approved receipt template with body placeholders for amount, currency,
  donation destination, and receipt URL. Receipt links contain an unguessable
  token; treat them as private.
- Keep the SantimPay private key, Resend key, and WhatsApp token server-side.
- On the first backend start after this update, the database repair makes
  `donations.donorEmail` nullable. Back up the database and ensure the database
  user has permission to alter the donations table before deployment.
- Configure direct-payment and payout method names from the partners enabled for
  your merchant. The current SDK does not expose a partner-list helper.
- B2C payouts can only be initiated by an authenticated admin in the dashboard.
  The current SDK's payout method is a transfer, not a gateway reversal/refund.
  Verify the original donation and account details before authorizing a transfer.

## Operational checks

Before launch, test successful, failed, cancelled, delayed, duplicate, and
invalid-signature callbacks using the provider-confirmed sandbox. Confirm that
only provider-confirmed `COMPLETED` callbacks or SDK status checks mark
donations paid, that the amount and currency match, and that rejected
fundraiser submissions remain unpublished.

Check backend logs for checkout initialization, callback processing, and receipt
delivery failures. A receipt delivery failure does not undo a confirmed payment;
the donation remains paid and `receiptDeliveryStatus` is marked `failed` for
follow-up.

## Current limitations

- The SDK's production base URL is fixed in the included package. Do not use
  live merchant credentials for sandbox testing until SantimPay provides the
  correct sandbox endpoint and the SDK configuration is updated accordingly.
- Receipt emails are HTML receipts with the configured logo. WhatsApp sends an
  approved-template message with a link to the branded receipt page; the receipt
  page can be printed or saved as PDF by the donor.
- Fundraiser submissions have no user account or document-upload flow in this
  first version. Admin review is required before publication.
