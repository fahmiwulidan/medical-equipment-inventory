(function (global) {
  'use strict';

  const SESSION_KEY = 'rsud_suyudi_session';
  const ATTEMPTS_KEY = 'rsud_suyudi_login_attempts';
  const LOCK_KEY = 'rsud_suyudi_login_lock';
  const LOCK_DURATION_MS = 2000;
  const MAX_ATTEMPTS = 5;
  const PROTECTED_ROUTES = /^(?:index|cetak-stiker)\.html(?:[?#].*)?$/;
  const credentials = global.RSUAuthCredentials;
  const encoder = new TextEncoder();

  function isHex(value, length) {
    return typeof value === 'string' && value.length === length && /^[a-f\d]+$/i.test(value);
  }

  function isConfigured() {
    return Boolean(credentials &&
      isHex(credentials.usernameSalt, 32) &&
      isHex(credentials.usernameHash, 64) &&
      isHex(credentials.passwordSalt, 32) &&
      isHex(credentials.passwordHash, 64));
  }

  function isAuthenticated() {
    return isConfigured() && global.sessionStorage.getItem(SESSION_KEY) === 'active';
  }

  function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function hashWithSalt(value, saltHex) {
    if (!global.crypto || !global.crypto.subtle) {
      throw new Error('Verifikasi aman tidak tersedia. Buka halaman melalui HTTPS atau localhost.');
    }

    const salt = hexToBytes(saltHex);
    const input = encoder.encode(value);
    const saltedInput = new Uint8Array(salt.length + input.length);
    saltedInput.set(salt);
    saltedInput.set(input, salt.length);
    const digest = await global.crypto.subtle.digest('SHA-256', saltedInput);
    return bytesToHex(new Uint8Array(digest));
  }

  async function matches(value, salt, expectedHash) {
    const actualHash = await hashWithSalt(value, salt);
    return actualHash === expectedHash;
  }

  function getLockRemaining() {
    const storedUntil = global.sessionStorage.getItem(LOCK_KEY);
    if (storedUntil === null) return 0;

    const lockUntil = Number(storedUntil);
    if (!Number.isFinite(lockUntil) || lockUntil <= Date.now()) {
      global.sessionStorage.removeItem(LOCK_KEY);
      global.sessionStorage.removeItem(ATTEMPTS_KEY);
      return 0;
    }
    return lockUntil - Date.now();
  }

  async function signIn(username, password) {
    if (!isConfigured()) {
      return { authenticated: false, configured: false, retryAfterMs: 0 };
    }

    const retryAfterMs = getLockRemaining();
    if (retryAfterMs > 0) {
      return { authenticated: false, configured: true, retryAfterMs };
    }

    const normalizedUsername = String(username).trim().toLowerCase();
    const [usernameMatches, passwordMatches] = await Promise.all([
      matches(normalizedUsername, credentials.usernameSalt, credentials.usernameHash),
      matches(password, credentials.passwordSalt, credentials.passwordHash)
    ]);

    if (usernameMatches && passwordMatches) {
      global.sessionStorage.setItem(SESSION_KEY, 'active');
      global.sessionStorage.removeItem(ATTEMPTS_KEY);
      global.sessionStorage.removeItem(LOCK_KEY);
      return { authenticated: true, configured: true, retryAfterMs: 0 };
    }

    const storedAttempts = Number(global.sessionStorage.getItem(ATTEMPTS_KEY) || '0');
    const attempts = Number.isFinite(storedAttempts) ? Math.max(0, storedAttempts) + 1 : 1;
    if (attempts >= MAX_ATTEMPTS) {
      global.sessionStorage.setItem(ATTEMPTS_KEY, '0');
      global.sessionStorage.setItem(LOCK_KEY, String(Date.now() + LOCK_DURATION_MS));
      return { authenticated: false, configured: true, retryAfterMs: LOCK_DURATION_MS };
    }

    global.sessionStorage.setItem(ATTEMPTS_KEY, String(attempts));
    return { authenticated: false, configured: true, retryAfterMs: 0 };
  }

  function signOut() {
    global.sessionStorage.removeItem(SESSION_KEY);
    global.location.replace('login.html');
  }

  function getReturnTo() {
    const requested = new URLSearchParams(global.location.search).get('returnTo') || '';
    return PROTECTED_ROUTES.test(requested) ? requested : 'index.html';
  }

  function requireAuth() {
    try {
      if (isConfigured() && isAuthenticated()) return;
    } catch (error) {
      global.location.replace('login.html?authError=session');
      return;
    }

    const currentRoute = `${global.location.pathname.split('/').pop()}${global.location.search}${global.location.hash}`;
    const returnTo = PROTECTED_ROUTES.test(currentRoute) ? currentRoute : 'index.html';
    global.location.replace(`login.html?returnTo=${encodeURIComponent(returnTo)}`);
  }

  function bindLogoutButtons() {
    document.querySelectorAll('[data-auth-logout]').forEach(button => {
      button.addEventListener('click', signOut);
    });
  }

  document.addEventListener('DOMContentLoaded', bindLogoutButtons);

  global.RSUAuth = Object.freeze({
    getReturnTo,
    isAuthenticated,
    isConfigured,
    requireAuth,
    signIn,
    signOut
  });

  if (document.documentElement.hasAttribute('data-auth-required')) {
    requireAuth();
    global.addEventListener('pageshow', requireAuth);
  }
})(window);
