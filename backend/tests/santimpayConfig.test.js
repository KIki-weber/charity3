import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { createSantimpaySdk } from "../config/santimpay.js";

test("createSantimpaySdk loads private and custom public PEM files", () => {
  const tempDirectory = mkdtempSync(join(tmpdir(), "santimpay-config-"));
  const privateKeyPath = join(tempDirectory, "private.pem");
  const publicKeyPath = join(tempDirectory, "public.pem");
  const env = {
    merchantId: process.env.SANTIMPAY_MERCHANT_ID,
    privateKey: process.env.SANTIMPAY_PRIVATE_KEY,
    privateKeyPath: process.env.SANTIMPAY_PRIVATE_KEY_PATH,
    publicKey: process.env.SANTIMPAY_PUBLIC_KEY,
    publicKeyPath: process.env.SANTIMPAY_PUBLIC_KEY_PATH,
  };
  const privateKey = "private key contents";
  const publicKey = "public key contents";

  try {
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.SANTIMPAY_MERCHANT_ID = "test-merchant";
    delete process.env.SANTIMPAY_PRIVATE_KEY;
    process.env.SANTIMPAY_PRIVATE_KEY_PATH = privateKeyPath;
    delete process.env.SANTIMPAY_PUBLIC_KEY;
    process.env.SANTIMPAY_PUBLIC_KEY_PATH = publicKeyPath;

    const sdk = createSantimpaySdk();

    assert.equal(sdk.merchantId, "test-merchant");
    assert.equal(sdk.privateKey, privateKey);
    assert.equal(sdk.publicKey, publicKey);
  } finally {
    if (env.merchantId === undefined) delete process.env.SANTIMPAY_MERCHANT_ID;
    else process.env.SANTIMPAY_MERCHANT_ID = env.merchantId;
    if (env.privateKey === undefined) delete process.env.SANTIMPAY_PRIVATE_KEY;
    else process.env.SANTIMPAY_PRIVATE_KEY = env.privateKey;
    if (env.privateKeyPath === undefined) delete process.env.SANTIMPAY_PRIVATE_KEY_PATH;
    else process.env.SANTIMPAY_PRIVATE_KEY_PATH = env.privateKeyPath;
    if (env.publicKey === undefined) delete process.env.SANTIMPAY_PUBLIC_KEY;
    else process.env.SANTIMPAY_PUBLIC_KEY = env.publicKey;
    if (env.publicKeyPath === undefined) delete process.env.SANTIMPAY_PUBLIC_KEY_PATH;
    else process.env.SANTIMPAY_PUBLIC_KEY_PATH = env.publicKeyPath;
    rmSync(tempDirectory, { recursive: true, force: true });
  }
});
