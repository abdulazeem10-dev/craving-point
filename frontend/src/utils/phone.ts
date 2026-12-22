/** Digits only, without a leading +91 or 0, so the same number typed two ways still matches. */
export function phoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/** A mobile number or a landline with its STD code: at least 10 digits. */
export function isValidPhone(phone: string): boolean {
  if (/[^\d+\s().-]/.test(phone)) return false;
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^\d{10}$/.test(digits) && !/^([0-9])\1{9}$/.test(digits) && /^[1-9]/.test(digits);
}

/**
 * "98765 43210" for a mobile number, also when typed as +91… or 0…; anything else (a landline) as typed.
 * The country code is left off: every customer is local.
 */
export function formatPhone(phone: string): string {
  let d = phone.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0') && /[6-9]/.test(d[1])) d = d.slice(1);
  if (d.length === 10 && /[6-9]/.test(d[0])) return `${d.slice(0, 5)} ${d.slice(5)}`;
  return phone.trim();
}

/** For the dialer: digits and a leading +. */
export const telUrl = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
