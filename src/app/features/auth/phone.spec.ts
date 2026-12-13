import { loginEmail, normalizePhone } from './phone';

// The same examples as the app's test/login_test.dart.
describe('phone', () => {
  it('gives one login for common ways of typing a number', () => {
    for (const input of [
      '0771234567',
      '077 123 4567',
      '771234567',
      '94771234567',
      '+94 77-123-4567',
    ]) {
      expect(normalizePhone(input), input).toBe('+94771234567');
    }
    expect(loginEmail('+94771234567')).toBe('94771234567@van.invalid');
  });

  it('keeps other country codes and rejects bad numbers', () => {
    expect(normalizePhone('+447911123456')).toBe('+447911123456');
    for (const input of ['', '123', '07712345678', 'abc', '+94123']) {
      expect(normalizePhone(input), input).toBeNull();
    }
  });
});
