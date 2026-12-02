/**
 * Mobile number + PIN login, with no SMS cost.
 * Supabase logs people in by email + password, so each mobile number gets a
 * hidden login email (never used for mail) and the PIN becomes the password.
 */

/** "98765 43210" or "+91 9876543210" → "919876543210", or null if not a valid Indian mobile. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^0+/, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? "91" + ten : null;
}

export function isValidPin(pin: string) {
  return /^\d{4,6}$/.test(pin);
}

export function loginEmail(phone91: string) {
  return `${phone91}@phone.ssdkirana.app`;
}

/** Supabase needs at least 6 characters, so the PIN is combined with the number. */
export function pinPassword(phone91: string, pin: string) {
  return `ssd:${phone91}:${pin}`;
}

export function displayPhone(phone91: string | null | undefined) {
  if (!phone91) return "";
  const ten = phone91.slice(-10);
  return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
}
