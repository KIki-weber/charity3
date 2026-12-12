# Request to SantimPay: Production and International Donations

**To:** SantimPay Merchant Onboarding / Technical Support  
**Subject:** Production activation, enabled payment methods, and international
donations for a charity

Dear SantimPay Team,

We are preparing to accept donations for **[legal charity name]** through our
website **[public website URL]**. Our backend API will be hosted at
**[public API URL]**. Please advise us on the production onboarding steps and
confirm the details below.

## Production account and credentials

1. Is our merchant account approved for live payments? If not, please list the
   documents and compliance steps still required for a registered charity.
2. Please provide or confirm our **production merchant ID**.
3. Our integration signs requests using ES256. Please confirm whether
   SantimPay issues a private key through a secure channel or whether we must
   generate a key pair and register its public key. Please specify the accepted
   PEM format and key-registration/rotation procedure. We will not send a
   private key by ordinary email.
4. Please confirm the production API base URL. Our bundled SDK currently uses
   `https://services.santimpay.com/api/v1/gateway`.

## Payment methods and exact integration names

Please provide the exact method/partner names enabled for this merchant and
confirm eligibility for each flow:

- Hosted checkout, customer-to-business (C2B).
- Direct phone payment, C2B, including the accepted phone-number format.
- Payouts, business-to-customer (B2C), if available and approved for our
  account.

Please also clarify which methods donors can use on the hosted checkout page,
which can be initiated directly by our backend, any transaction limits, and
whether there is a supported method-list API. We will only display methods
enabled for our merchant.

## International donations

Can donors located outside Ethiopia donate to our Ethiopian charity account?
Please confirm:

- Supported donor countries and international payment methods (for example,
  international cards or wallets, if available).
- Whether the donor is charged in ETB or another currency, which currencies are
  supported, and the currency/amount reported in callbacks and status queries.
- Settlement currency, conversion rate handling, fees, limits, and settlement
  timing.
- Any card authentication, chargeback, refund, charity/KYC, or regulatory
  requirements for cross-border donations.
- Whether international payments use the same hosted checkout, direct-payment,
  callback, and transaction-status APIs, or require a separate integration.

Our current application records and verifies donations in ETB. Please tell us
whether international transactions can be presented/settled as ETB. If
callbacks report another currency, we will need to update the application
before enabling that flow.

## Notifications, callback verification, and testing

Our intended callback URL is:

```text
[PUBLIC_API_URL]/api/payments/santimpay/callback
```

Please confirm the callback registration process, required signature header,
callback signing public key, retry behavior, and the expected success, failure,
and cancellation statuses. The SDK includes a default callback public key;
please confirm whether it is current for production or provide the replacement
public key and rotation instructions.

Please also provide a **separate sandbox endpoint and sandbox credentials** so
we can test without creating real transactions. We understand that our current
SDK targets production by default and that a test merchant ID alone does not
switch it to sandbox.

Please send credentials only through your approved secure channel. We can
provide our public site/API URLs, registered charity documentation, settlement
account details, and public signing key through your approved onboarding
process.

Thank you,  
**[authorized representative name]**  
**[role]**  
**[charity legal name]**  
**[official contact email and phone]**
