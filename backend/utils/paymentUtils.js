export const toMinorUnits = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const amount = String(value).trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(amount)) return null;

  const [whole, fraction = ""] = amount.split(".");
  const minorUnits = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minorUnits) && minorUnits >= 100 && minorUnits <= 1000000000
    ? minorUnits
    : null;
};

export const amountsMatch = (left, right) => {
  const leftMinorUnits = toMinorUnits(left);
  const rightMinorUnits = toMinorUnits(right);
  return leftMinorUnits !== null && leftMinorUnits === rightMinorUnits;
};

export const normalizeProviderStatus = (payload) =>
  String(payload?.Status ?? payload?.status ?? "").toUpperCase();

export const isValidEmail = (value) =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isValidOptionalEmail = (value) =>
  value === undefined || value === null || value === "" || isValidEmail(value);

export const isValidPhone = (value) =>
  typeof value === "string" && /^\+[1-9]\d{7,14}$/.test(value.trim());

export const isValidSantimPayPhone = (value) =>
  typeof value === "string" && /^\+251\d{9}$/.test(value.trim());
