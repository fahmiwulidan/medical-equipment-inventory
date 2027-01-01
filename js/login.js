(function () {
  'use strict';

  const form = document.getElementById('loginForm');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const passwordToggle = document.getElementById('passwordToggle');
  const submitButton = document.getElementById('loginSubmit');
  const errorMessage = document.getElementById('loginError');
  const auth = window.RSUAuth;
  let sessionAvailable = true;
  let isSubmitting = false;
  let lockedUntil = 0;

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  try {
    if (auth.isConfigured() && auth.isAuthenticated()) {
      window.location.replace(auth.getReturnTo());
      return;
    }
  } catch (error) {
    sessionAvailable = false;
    submitButton.disabled = true;
    showError('Sesi tidak tersedia. Periksa pengaturan penyimpanan browser.');
  }

  if (new URLSearchParams(window.location.search).get('authError') === 'session') {
    sessionAvailable = false;
    submitButton.disabled = true;
    showError('Sesi tidak tersedia. Periksa pengaturan penyimpanan browser.');
  }

  window.addEventListener('pageshow', () => {
    try {
      if (auth.isConfigured() && auth.isAuthenticated()) window.location.replace(auth.getReturnTo());
    } catch (error) {
      sessionAvailable = false;
      submitButton.disabled = true;
      showError('Sesi tidak tersedia. Periksa pengaturan penyimpanan browser.');
    }
  });

  passwordToggle.addEventListener('click', () => {
    const isVisible = password.type === 'text';
    password.type = isVisible ? 'password' : 'text';
    passwordToggle.classList.toggle('is-visible', !isVisible);
    passwordToggle.setAttribute('aria-label', isVisible ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
    passwordToggle.setAttribute('aria-pressed', String(!isVisible));
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (isSubmitting || !sessionAvailable || Date.now() < lockedUntil) return;

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.classList.add('is-loading');
    errorMessage.hidden = true;
    password.removeAttribute('aria-invalid');

    try {
      const result = await auth.signIn(username.value, password.value);
      if (!result.configured) {
        showError('Akses belum disiapkan. Jalankan node scripts/setup-access.mjs dari terminal.');
        return;
      }

      if (!result.authenticated) {
        showError('Nama pengguna atau kata sandi tidak sesuai.');
        password.setAttribute('aria-invalid', 'true');
        if (result.retryAfterMs > 0) {
          lockedUntil = Date.now() + result.retryAfterMs;
          window.setTimeout(() => {
            lockedUntil = 0;
            if (sessionAvailable) submitButton.disabled = false;
          }, result.retryAfterMs);
        }
        return;
      }

      window.location.replace(auth.getReturnTo());
    } catch (error) {
      showError(error.message || 'Tidak dapat memverifikasi akses. Periksa pengaturan browser.');
    } finally {
      isSubmitting = false;
      submitButton.classList.remove('is-loading');
      if (sessionAvailable && Date.now() >= lockedUntil) submitButton.disabled = false;
    }
  });
})();
