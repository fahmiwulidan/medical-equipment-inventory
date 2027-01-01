/**
 * Halaman Publik Hasil Scan QR di HP — RSU dr. Suyudi
 */
(function () {
  'use strict';

  const Store = window.AlkesStore;
  const WA_CS_NUMBER = '6285719916327';
  const CALIBRATION_WARN_DAYS = 30;

  const container = document.getElementById('detailContainer');
  const waFloatingLink = document.getElementById('waFloatingLink');

  function buildReportWaUrl(item) {
    const msg = [
      'Halo Tim IPSRS / Customer Service RSU dr. Suyudi, saya ingin melaporkan kerusakan alat kesehatan:',
      '',
      `Nama Alat: ${item.namaAlat || '-'}`,
      `Kode Inventaris: ${item.kodeInventaris || '-'}`,
      `Unit Ruangan: ${item.namaUnit || '-'}`,
      `Merk/Type: ${item.merkType || '-'}`,
      `No. Seri: ${item.noSeri || '-'}`,
      '',
      'Keluhan: '
    ].join('\n');
    return `https://wa.me/${WA_CS_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function buildFloatingCsUrl(item) {
    const msg = [
      'Halo Customer Service Inventaris Alkes RSU dr. Suyudi, saya butuh bantuan terkait alat berikut:',
      `Nama Alat: ${item.namaAlat || '-'}`,
      `Kode Inventaris: ${item.kodeInventaris || '-'}`,
      `Unit Ruangan: ${item.namaUnit || '-'}`
    ].join('\n');
    return `https://wa.me/${WA_CS_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function renderNotFound(kode) {
    container.innerHTML = `
      <div style="padding:2rem 1.35rem; text-align:center;">
        <div class="empty-icon" style="background:var(--rose-50); color:var(--rose-600);">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 style="margin:0 0 0.45rem; font-size:1.15rem;">Alat Tidak Ditemukan</h2>
        <p style="margin:0 0 1rem; font-size:0.86rem; color:var(--text-muted);">
          ${kode ? `Kode inventaris <code>${Store.escapeHtml(kode)}</code> tidak ditemukan di database.` : 'Parameter kode inventaris belum diberikan.'}
        </p>
        <form id="lookupForm" style="display:flex; gap:0.5rem; margin-bottom:1rem;">
          <input type="text" id="lookupKode" class="form-control" placeholder="Masukkan kode (misal: HD/ECG/01/20)" value="${Store.escapeHtml(kode || '')}" />
          <button type="submit" class="btn btn-primary btn-sm">Cari</button>
        </form>
        <a href="index.html" class="btn btn-secondary btn-sm">Buka Daftar Inventaris</a>
      </div>
    `;

    document.getElementById('lookupForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const val = document.getElementById('lookupKode').value.trim();
      if (val) window.location.href = `detail.html?kode=${encodeURIComponent(val)}`;
    });
  }

  function renderDetail(item) {
    const isBad = item.kondisi === 'Buruk';
    const cal = Store.getCalibrationStatus(item.habisMasaKalibrasi, CALIBRATION_WARN_DAYS);

    let calClass = 'cal-none';
    let calTitle = 'Kalibrasi Belum Diatur';
    let calIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';

    if (cal.status === 'active') {
      calClass = 'cal-active';
      calTitle = 'Kalibrasi Aktif';
      calIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
    } else if (cal.status === 'soon') {
      calClass = 'cal-soon';
      calTitle = 'Kalibrasi Mendekati Habis';
      calIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    } else if (cal.status === 'expired') {
      calClass = 'cal-expired';
      calTitle = 'Kalibrasi Kadaluarsa';
      calIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    }

    const condBanner = isBad
      ? `<div class="status-banner bad">
           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
           Perlu Perbaikan
         </div>`
      : `<div class="status-banner good">
           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
           Baik
         </div>`;

    const waReportHref = buildReportWaUrl(item);
    if (waFloatingLink) {
      waFloatingLink.href = buildFloatingCsUrl(item);
    }

    container.innerHTML = `
      <div class="detail-hero">
        ${condBanner}
        <h1 class="detail-title">${Store.escapeHtml(item.namaAlat || 'Alat Kesehatan')}</h1>
        <div class="detail-code-row">
          <span class="code-badge">${Store.escapeHtml(item.kodeInventaris || '-')}</span>
          <span class="unit-tag">${Store.escapeHtml(item.namaUnit || '-')}</span>
        </div>
      </div>

      <div class="cal-card ${calClass}">
        <div style="flex-shrink:0;">${calIcon}</div>
        <div style="min-width:0;">
          <div style="font-size:0.86rem; font-weight:700;">${calTitle}</div>
          <div style="font-size:0.78rem; margin-top:0.1rem;">
            Masa Berlaku: <strong>${Store.escapeHtml(cal.displayDate)}</strong> &bull; ${Store.escapeHtml(cal.label)}
          </div>
        </div>
      </div>

      <div class="spec-list">
        <div class="spec-row">
          <span class="spec-label">Unit Ruangan</span>
          <span class="spec-val">${Store.escapeHtml(item.namaUnit || '-')}</span>
        </div>
        <div class="spec-row">
          <span class="spec-label">Merk / Type</span>
          <span class="spec-val">${Store.escapeHtml(item.merkType || '-')}</span>
        </div>
        <div class="spec-row">
          <span class="spec-label">No. Seri</span>
          <span class="spec-val" style="font-family:var(--font-mono); font-size:0.82rem;">${Store.escapeHtml(item.noSeri || '-')}</span>
        </div>
        <div class="spec-row">
          <span class="spec-label">NO. AKL / AKD</span>
          <span class="spec-val">${Store.escapeHtml(item.noAklAkd || '-')}</span>
        </div>
        <div class="spec-row">
          <span class="spec-label">Jumlah</span>
          <span class="spec-val">${Store.escapeHtml(item.jumlah || 1)} Unit</span>
        </div>
        <div class="spec-row">
          <span class="spec-label">Tahun Pengadaan</span>
          <span class="spec-val">${Store.escapeHtml(item.tahunPengadaan || '-')}</span>
        </div>
      </div>

      <div class="detail-actions">
        <a href="${waReportHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          Laporkan Kerusakan via WhatsApp
        </a>

        <div style="display:flex; gap:0.5rem;">
          <a href="cetak-stiker.html?kode=${encodeURIComponent(item.kodeInventaris)}" class="btn btn-secondary" style="flex:1;">Cetak Stiker QR</a>
          <a href="index.html" class="btn btn-teal-outline" style="flex:1;">Lihat Semua Alat</a>
        </div>
      </div>
    `;
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const kode = params.get('kode') || '';
    const fallbackParam = params.get('d') || '';

    const loaded = await Store.loadInventory();
    let item = Store.findByKode(loaded.items, kode);

    if (!item && fallbackParam) {
      item = Store.decodeFallbackPayload(fallbackParam);
    }

    if (!item) {
      renderNotFound(kode);
      return;
    }

    renderDetail(item);
  }

  init();
})();
