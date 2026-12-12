import { readFileSync } from "node:fs";
import SantimpaySdk from "santimpay-wallet-sdk";

const readPem = (value, filePath) => {
  if (filePath) return readFileSync(filePath, "utf8");
  return value?.replace(/\\n/g, "\n");
};

export const createSantimpaySdk = () => {
  const merchantId = process.env.SANTIMPAY_MERCHANT_ID;
  const privateKey = readPem(
    process.env.SANTIMPAY_PRIVATE_KEY,
    process.env.SANTIMPAY_PRIVATE_KEY_PATH
  );
  const publicKey = readPem(
    process.env.SANTIMPAY_PUBLIC_KEY,
    process.env.SANTIMPAY_PUBLIC_KEY_PATH
  );

  if (!merchantId || !privateKey) return null;
  return new SantimpaySdk(merchantId, privateKey, publicKey);
};
