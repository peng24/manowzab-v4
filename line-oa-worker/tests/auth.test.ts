import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  parseCookie,
  timingSafeEqualString,
  verifySessionToken,
} from '../src/auth';

describe('auth helpers', () => {
  it('compares strings securely in constant time', async () => {
    expect(await timingSafeEqualString('123456', '123456')).toBe(true);
    expect(await timingSafeEqualString('123456', '123457')).toBe(false);
    expect(await timingSafeEqualString('short', 'longer-string')).toBe(false);
  });

  it('signs and verifies stateless session tokens', async () => {
    const secret = 'test-secret-key-at-least-16-chars';
    const token = await createSessionToken(secret, 3600);
    expect(await verifySessionToken(token, secret)).toBe(true);
    expect(await verifySessionToken(token, 'wrong-secret-key-value')).toBe(false);
    expect(await verifySessionToken(`${token}tampered`, secret)).toBe(false);
  });

  it('rejects expired session tokens', async () => {
    const secret = 'test-secret-key-at-least-16-chars';
    const expired = await createSessionToken(secret, -10);
    expect(await verifySessionToken(expired, secret)).toBe(false);
  });

  it('parses cookies cleanly', () => {
    expect(parseCookie('a=1; mz_admin_session=abc.123.xyz; b=2', 'mz_admin_session')).toBe(
      'abc.123.xyz',
    );
    expect(parseCookie(null, 'mz_admin_session')).toBeNull();
  });
});
