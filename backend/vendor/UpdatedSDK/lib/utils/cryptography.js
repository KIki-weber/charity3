import jwt from "jsonwebtoken";
export function sign(payload, privateKey, algorithm) {
  return jwt.sign(JSON.stringify(payload), privateKey, {
    algorithm
  });
}
export function signES256(payload, privateKey) {
  return sign(payload, privateKey, 'ES256');
}

// Verifies an ES256-signed JWT and returns its decoded payload.
// The algorithm is pinned so "none" and HS256 key-confusion tokens are rejected.
export function verifyES256(token, publicKey, options = {}) {
  return jwt.verify(token, publicKey, {
    ...options,
    algorithms: ['ES256']
  });
}