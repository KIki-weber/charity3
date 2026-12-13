export const PRODUCTION_BASE_URL = "https://services.santimpay.com/api/v1/gateway";

// Headers sent with every gateway request
export const REQUEST_HEADERS = {
  "Content-Type": "application/json",
  "Accept": "application/json",
  "User-Agent": "SantimPaySDK/1.0",
};

// Header SantimPay uses to send the ES256 JWT that signs a notifyUrl callback
export const CALLBACK_SIGNATURE_HEADER = "signed-token";

// SantimPay public key used to verify callbacks sent to notifyUrl (ES256 / P-256).
// Used by default; can be overridden via the 3rd SantimpaySdk constructor argument.
export const SANTIMPAY_PUBLIC_KEY = `
-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEolRRlv+Mb6VLwSe1fPIL0O570Al2
jvTIJQdQVjj4z354gSJ3oBUI5JQXDW3pPSfqhCXyuqu3xsqJVapup3RpuA==
-----END PUBLIC KEY-----
`;
