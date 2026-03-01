export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

export const STRENGTH_LABELS: Record<PasswordStrengthLevel, string> = {
  0: "Très faible",
  1: "Faible",
  2: "Moyen",
  3: "Fort",
  4: "Très fort",
};

/**
 * Returns a strength level 0-4 and whether the password meets minimum requirements (level >= 2).
 * Criteria: length, lowercase, uppercase, number, special character.
 */
export function getPasswordStrength(password: string): {
  level: PasswordStrengthLevel;
  meetsMinimum: boolean;
} {
  if (!password) {
    return { level: 0, meetsMinimum: false };
  }
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const len = password.length;

  let score = 0;
  if (len >= 8) score++;
  if (len >= 12) score++;
  if (hasLower && hasUpper) score++;
  if (hasNumber) score++;
  if (hasSpecial) score++;

  const level = Math.min(4, score) as PasswordStrengthLevel;
  const meetsMinimum = len >= 8 && (hasLower && hasUpper || hasNumber || hasSpecial);
  return { level, meetsMinimum };
}
