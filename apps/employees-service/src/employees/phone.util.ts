// The product currently targets Kyrgyzstan: +996 followed by 9 digits.
export const PHONE_PATTERN = /^\+996\d{9}$/;
export const PHONE_MESSAGE =
  'phone must be a valid Kyrgyzstan number, e.g. +996555123456';

// Accepts "+996 555 123 456", "996555123456", "0555 123-456" and "555123456"
// and returns "+996555123456". Anything else is returned unchanged so that
// validation can reject it.
export function normalizePhone(value: string) {
  const compact = value.replace(/[\s()-]/g, '');
  const match = /^(?:\+?996|0)?(\d{9})$/.exec(compact);
  return match ? `+996${match[1]}` : value;
}
