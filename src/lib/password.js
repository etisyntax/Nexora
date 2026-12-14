/**
 * One password policy for sign up, reset and profile changes.
 * The checklist is shown live under the field, and the same rules block
 * the form, so what the user sees is exactly what is enforced.
 */

const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
  'qwerty123', 'qwertyuiop', '11111111', '00000000', 'abc12345', 'iloveyou1',
  'nexora123', 'welcome1', 'admin123', 'letmein1', 'password1!', 'password@123', 'p@ssw0rd', 'p@ssword1', 'admin@123', 'welcome@123', 'qwerty@123',
]);

export const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { key: 'upper', label: 'A capital letter', test: (v) => /[A-Z]/.test(v) },
  { key: 'lower', label: 'A small letter', test: (v) => /[a-z]/.test(v) },
  { key: 'number', label: 'A number', test: (v) => /\d/.test(v) },
  { key: 'special', label: 'A special character (!@#$...)', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
  { key: 'common', label: 'Not a common password', test: (v) => v.length > 0 && !COMMON.has(v.toLowerCase()) },
];

export function checkPassword(value = '') {
  return PASSWORD_RULES.map((rule) => ({ ...rule, ok: rule.test(value) }));
}

/** First problem as a sentence, or '' when the password is acceptable. */
export function passwordProblem(value = '', confirm) {
  const failed = checkPassword(value).find((r) => !r.ok);
  if (failed) {
    if (failed.key === 'common') return 'That password is too easy to guess. Choose another.';
    return `Password needs: ${failed.label.toLowerCase()}.`;
  }
  if (confirm !== undefined && value !== confirm) return 'Passwords do not match.';
  return '';
}
