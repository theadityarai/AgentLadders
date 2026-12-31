export interface PasswordRuleResult {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export function getPasswordRuleChecks(password: string): PasswordRuleResult {
  const pw = typeof password === 'string' ? password : '';
  return {
    minLength: pw.length >= 8,
    hasUppercase: /[A-Z]/.test(pw),
    hasLowercase: /[a-z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
    hasSpecialChar: /[^A-Za-z0-9]/.test(pw),
  };
}

export function validatePasswordComplexity(password: string): { valid: boolean; reason?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, reason: 'Password is required.' };
  }
  const rules = getPasswordRuleChecks(password);
  if (!rules.minLength) {
    return { valid: false, reason: 'Password must be at least 8 characters long.' };
  }
  if (!rules.hasUppercase) {
    return { valid: false, reason: 'Password must contain at least 1 uppercase letter (A-Z).' };
  }
  if (!rules.hasLowercase) {
    return { valid: false, reason: 'Password must contain at least 1 lowercase letter (a-z).' };
  }
  if (!rules.hasNumber) {
    return { valid: false, reason: 'Password must contain at least 1 number (0-9).' };
  }
  if (!rules.hasSpecialChar) {
    return { valid: false, reason: 'Password must contain at least 1 special character (e.g. @, #, $, !, %).' };
  }
  return { valid: true };
}
