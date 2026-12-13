/**
 * Phone numbers are the login name. Must produce exactly the same values as the
 * app's lib/features/auth/domain/phone.dart. See the app's DATA_MODEL.md.
 */

/**
 * `+94771234567`, or null when `input` is not a usable number.
 * Numbers without a country code are taken to be Sri Lankan.
 */
export function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, '');

  if (cleaned.startsWith('+') && !cleaned.startsWith('+94')) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }
  const match = /^(?:\+94|94|0)?([1-9]\d{8})$/.exec(cleaned);
  return match ? `+94${match[1]}` : null;
}

/** Firebase Auth needs an email address. `.invalid` can never receive mail. */
export function loginEmail(normalizedPhone: string): string {
  return `${normalizedPhone.substring(1)}@van.invalid`;
}
