/**
 * Dashboard & Manajemen Data Alkes — RSU dr. Suyudi
 */
(function () {
  'use strict';

  const Store = window.AlkesStore;
  const Excel = window.AlkesExcel;
  const CALIBRATION_WARN_DAYS = 30;

  const state = {
    items: [],
    filtered: [],
    selectedIds: new Set(),
    page: 1,
    pageSize: 25,
    search: '',
    unit: '',
    kondisi: '',
    kalibrasi: '',
    kodeManualOverride: false,
    pendingImport: null,
    popoverPinned: false,
    quickCalId: null
  };

  const els = {
    dataSourceInfo: document.getElementById('dataSourceInfo'),
    emptyBanner: document.getElementById('emptyBanner'),
    statTotal: document.getElementById('statTotal'),
    statTotalQty: document.getElementById('statTotalQty'),
    statBaik: document.getElementById('statBaik'),
    statBaikPct: document.getElementById('statBaikPct'),
    statBuruk: document.getElementById('statBuruk'),
    statBurukPct: document.getElementById('statBurukPct'),
    statKalibrasi: document.getElementById('statKalibrasi'),
    statKalibrasiDetail: document.getElementById('statKalibrasiDetail'),
    cardTotalFilter: document.getElementById('cardTotalFilter'),
    cardGoodFilter: document.getElementById('cardGoodFilter'),
    cardBadFilter: document.getElementById('cardBadFilter'),
    cardCalAlert: document.getElementById('cardCalAlert'),
    searchInput: document.getElementById('searchInput'),
    filterUnit: document.getElementById('filterUnit'),
    filterKondisi: document.getElementById('filterKondisi'),
    filterKalibrasi: document.getElementById('filterKalibrasi'),
    btnResetFilter: document.getElementById('btnResetFilter'),
    btnPrintSelected: document.getElementById('btnPrintSelected'),
    selectedCount: document.getElementById('selectedCount'),
    checkAllPage: document.getElementById('checkAllPage'),
    tableBody: document.getElementById('tableBody'),
    emptyTableState: document.getElementById('emptyTableState'),
    emptyTableMsg: document.getElementById('emptyTableMsg'),
    paginationInfo: document.getElementById('paginationInfo'),
    pageSizeSelect: document.getElementById('pageSizeSelect'),
    paginationControls: document.getElementById('paginationControls'),
    excelFileInput: document.getElementById('excelFileInput'),
    btnImportExcel: document.getElementById('btnImportExcel'),
    btnBannerImport: document.getElementById('btnBannerImport'),
    btnLoadSample: document.getElementById('btnLoadSample'),
    btnExportExcel: document.getElementById('btnExportExcel'),
    btnAddAlkes: document.getElementById('btnAddAlkes'),
    importGroup: document.getElementById('importGroup'),
    btnImportInfo: document.getElementById('btnImportInfo'),
    importPopover: document.getElementById('importPopover'),
    popoverBackdrop: document.getElementById('popoverBackdrop'),
    btnClosePopover: document.getElementById('btnClosePopover'),
    btnDownloadTemplate: document.getElementById('btnDownloadTemplate'),
    alkesModal: document.getElementById('alkesModal'),
    alkesModalTitle: document.getElementById('alkesModalTitle'),
    alkesForm: document.getElementById('alkesForm'),
    fieldId: document.getElementById('fieldId'),
    fieldUnit: document.getElementById('fieldUnit'),
    fieldNo: document.getElementById('fieldNo'),
    fieldNama: document.getElementById('fieldNama'),
    fieldSingkatan: document.getElementById('fieldSingkatan'),
    fieldTahun: document.getElementById('fieldTahun'),
    fieldKode: document.getElementById('fieldKode'),
    fieldJumlah: document.getElementById('fieldJumlah'),
    fieldMerk: document.getElementById('fieldMerk'),
    fieldSeri: document.getElementById('fieldSeri'),
    fieldAkl: document.getElementById('fieldAkl'),
    fieldKondisi: document.getElementById('fieldKondisi'),
    fieldKalibrasi: document.getElementById('fieldKalibrasi'),
    btnAutoKode: document.getElementById('btnAutoKode'),
    btnSaveAlkes: document.getElementById('btnSaveAlkes'),
    importConfirmModal: document.getElementById('importConfirmModal'),
    importConfirmText: document.getElementById('importConfirmText'),
    btnImportMerge: document.getElementById('btnImportMerge'),
    btnImportReplace: document.getElementById('btnImportReplace'),
    importModal: document.getElementById('importModal'),
    importSummaryBody: document.getElementById('importSummaryBody'),
    calPopoverBackdrop: document.getElementById('calPopoverBackdrop'),
    calQuickPopover: document.getElementById('calQuickPopover'),
    calQuickSub: document.getElementById('calQuickSub'),
    btnCloseCalQuick: document.getElementById('btnCloseCalQuick'),
    quickCalDate: document.getElementById('quickCalDate'),
    btnQuickPlusYear: document.getElementById('btnQuickPlusYear'),
    btnQuickClear: document.getElementById('btnQuickClear'),
    btnQuickSave: document.getElementById('btnQuickSave'),
    toastContainer: document.getElementById('toastContainer')
  };

  function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.24s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function syncModalBodyState() {
    const anyOpen = document.querySelectorAll('.modal-backdrop.open').length > 0;
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function openModal(id) {
    window.AppleSelect?.closeAll();
    closePopover();
    closeCalQuickPopover();
    hideFloatingTip();
    document.getElementById(id)?.classList.add('open');
    syncModalBodyState();
  }

  function closeModal(id) {
    window.AppleSelect?.closeAll();
    document.getElementById(id)?.classList.remove('open');
    syncModalBodyState();
  }

  // =========================================================================
  // Apple Frosted Import Info Popover (Desktop Hover+Pin vs Mobile Bottom Sheet)
  // =========================================================================
  let popoverTimer = null;

  function isDesktopPointer() {
    return Boolean(
      window.matchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      window.innerWidth >= 640
    );
  }

  function openPopover(pinned = false) {
    clearTimeout(popoverTimer);
    window.AppleSelect?.closeAll();
    closeCalQuickPopover();
    if (pinned) state.popoverPinned = true;
    els.importPopover.classList.add('open');
    els.popoverBackdrop.classList.add('open');
    els.btnImportInfo.setAttribute('aria-expanded', 'true');
    if (!isDesktopPointer()) {
      document.body.classList.add('popover-open');
    }
  }

  function closePopover() {
    clearTimeout(popoverTimer);
    state.popoverPinned = false;
    els.importPopover.classList.remove('open');
    els.popoverBackdrop.classList.remove('open');
    els.btnImportInfo.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('popover-open');
  }

  function scheduleClosePopover() {
    if (!isDesktopPointer() || state.popoverPinned) return;
    clearTimeout(popoverTimer);
    popoverTimer = setTimeout(() => {
      if (!state.popoverPinned) closePopover();
    }, 220);
  }

  function bindPopoverEvents() {
    els.btnImportInfo.addEventListener('mouseenter', () => {
      if (!isDesktopPointer()) return;
      openPopover(false);
    });
    els.btnImportInfo.addEventListener('mouseleave', scheduleClosePopover);

    els.importPopover.addEventListener('mouseenter', () => {
      if (!isDesktopPointer()) return;
      clearTimeout(popoverTimer);
    });
    els.importPopover.addEventListener('mouseleave', scheduleClosePopover);

    els.btnImportInfo.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = els.importPopover.classList.contains('open');
      if (isDesktopPointer()) {
        if (isOpen && state.popoverPinned) closePopover();
        else openPopover(true);
      } else {
        if (isOpen) closePopover();
        else openPopover(true);
      }
    });

    els.btnClosePopover.addEventListener('click', e => {
      e.stopPropagation();
      closePopover();
    });

    els.popoverBackdrop.addEventListener('click', e => {
      e.stopPropagation();
      closePopover();
    });

    document.addEventListener('click', e => {
      if (!els.importPopover.classList.contains('open')) return;
      if (els.importGroup.contains(e.target)) return;
      closePopover();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closePopover();
        closeCalQuickPopover();
      }
    });

    els.btnDownloadTemplate.addEventListener('click', () => {
      Excel.downloadTemplateExcel();
      closePopover();
      showToast('Template Excel 20 sheet berhasil diunduh.', 'success');
    });
  }

  // =========================================================================
  // Floating Apple Tooltip (Action Icons & Quick Calibration Badge)
  // =========================================================================
  let floatingTipEl = null;

  function ensureFloatingTip() {
    if (!floatingTipEl) {
      floatingTipEl = document.createElement('div');
      floatingTipEl.className = 'floating-tip';
      floatingTipEl.setAttribute('role', 'tooltip');
      document.body.appendChild(floatingTipEl);
    }
    return floatingTipEl;
  }

  function showFloatingTip(target) {
    if (!isDesktopPointer() || !target) return;
    const text = target.getAttribute('data-tip');
    if (!text) return;
    const tip = ensureFloatingTip();
    tip.textContent = text;
    const rect = target.getBoundingClientRect();
    const centerX = Math.min(window.innerWidth - 60, Math.max(60, rect.left + rect.width / 2));
    const showBelow = rect.top < 48;
    tip.style.left = `${centerX}px`;
    tip.style.top = showBelow ? `${rect.bottom + 8}px` : `${rect.top - 34}px`;
    tip.classList.add('open');
  }

  function hideFloatingTip() {
    if (floatingTipEl) floatingTipEl.classList.remove('open');
  }

  function bindFloatingTips() {
    els.tableBody.addEventListener('mouseover', e => {
      const target = e.target.closest('[data-tip]');
      if (target) showFloatingTip(target);
      else hideFloatingTip();
    });
    els.tableBody.addEventListener('mouseout', e => {
      const target = e.target.closest('[data-tip]');
      if (target && !target.contains(e.relatedTarget)) hideFloatingTip();
    });
    window.addEventListener('scroll', hideFloatingTip, true);
  }

  // =========================================================================
  // Quick Edit Calibration Popover
  // =========================================================================
  function positionCalQuickPopover(triggerBtn) {
    const pop = els.calQuickPopover;
    if (!isDesktopPointer() || !triggerBtn) {
      pop.style.top = '';
      pop.style.bottom = '';
      pop.style.left = '';
      return;
    }
    const rect = triggerBtn.getBoundingClientRect();
    const popW = 288;
    const popH = 178;
    const margin = 12;
    let left = rect.right - popW;
    if (left < margin) left = rect.left;
    if (left + popW > window.innerWidth - margin) left = window.innerWidth - margin - popW;

    const openUp = (window.innerHeight - rect.bottom) < (popH + 16) && rect.top > popH;
    pop.style.left = `${Math.max(margin, left)}px`;
    if (openUp) {
      pop.style.top = 'auto';
      pop.style.bottom = `${window.innerHeight - rect.top + 8}px`;
    } else {
      pop.style.bottom = 'auto';
      pop.style.top = `${rect.bottom + 8}px`;
    }
  }

  function openCalQuickPopover(id, triggerBtn) {
    const item = state.items.find(i => i.id === id);
    if (!item) return;
    closePopover();
    window.AppleSelect?.closeAll();
    hideFloatingTip();

    state.quickCalId = id;
    els.calQuickSub.textContent = `${item.kodeInventaris || '-'} · ${item.namaAlat}`;
    els.quickCalDate.value = Store.parseFlexibleDate(item.habisMasaKalibrasi) || '';

    positionCalQuickPopover(triggerBtn);
    els.calQuickPopover.classList.add('open');
    if (!isDesktopPointer()) {
      els.calPopoverBackdrop.classList.add('open');
      document.body.classList.add('popover-open');
    } else {
      els.calPopoverBackdrop.classList.remove('open');
    }
  }

  function closeCalQuickPopover() {
    state.quickCalId = null;
    els.calQuickPopover.classList.remove('open');
    els.calPopoverBackdrop.classList.remove('open');
    if (!els.importPopover.classList.contains('open')) {
      document.body.classList.remove('popover-open');
    }
  }

  function saveQuickCalibration(newDateVal, msg) {
    if (!state.quickCalId) return;
    const idx = state.items.findIndex(i => i.id === state.quickCalId);
    if (idx === -1) return;

    const item = state.items[idx];
    const cleanVal = String(newDateVal || '').trim();
    state.items[idx] = {
      ...item,
      habisMasaKalibrasi: cleanVal,
      updatedAt: new Date().toISOString()
    };

    closeCalQuickPopover();
    persistAndRefresh();
    showToast(msg, 'success');
  }

  function bindQuickCalEvents() {
    els.btnCloseCalQuick.addEventListener('click', e => {
      e.stopPropagation();
      closeCalQuickPopover();
    });

    els.calPopoverBackdrop.addEventListener('click', e => {
      e.stopPropagation();
      closeCalQuickPopover();
    });

    els.btnQuickPlusYear.addEventListener('click', () => {
      const cur = els.quickCalDate.value;
      let y, m, d;
      if (/^\d{4}-\d{2}-\d{2}$/.test(cur)) {
        [y, m, d] = cur.split('-').map(Number);
      } else {
        const now = new Date();
        y = now.getFullYear();
        m = now.getMonth() + 1;
        d = now.getDate();
      }
      const nextY = y + 1;
      const maxDay = new Date(nextY, m, 0).getDate();
      els.quickCalDate.value = `${String(nextY).padStart(4, '0')}-${Store.pad2(m)}-${Store.pad2(Math.min(d, maxDay))}`;
    });

    els.btnQuickClear.addEventListener('click', () => {
      saveQuickCalibration('', 'Tanggal kalibrasi dihapus.');
    });

    els.btnQuickSave.addEventListener('click', () => {
      const val = els.quickCalDate.value;
      saveQuickCalibration(val, val ? 'Masa kalibrasi diperbarui.' : 'Tanggal kalibrasi dikosongkan.');
    });

    document.addEventListener('click', e => {
      if (!els.calQuickPopover.classList.contains('open')) return;
      if (els.calQuickPopover.contains(e.target) || e.target.closest('.cal-quick-btn')) return;
      closeCalQuickPopover();
    });

    window.addEventListener('resize', () => {
      if (els.calQuickPopover.classList.contains('open') && !isDesktopPointer()) {
        positionCalQuickPopover(null);
      }
    });
  }

  // =========================================================================
  // Data Rendering & Filters
  // =========================================================================
  function populateUnitDropdowns() {
    const allUnits = [...new Set([
      ...Store.UNIT_SHEETS,
      ...state.items.map(i => i.namaUnit).filter(Boolean)
    ])];

    const counts = {};
    state.items.forEach(i => {
      counts[i.namaUnit] = (counts[i.namaUnit] || 0) + 1;
    });

    const prevFilter = els.filterUnit.value;
    els.filterUnit.innerHTML = `<option value="">Pilih Unit Ruangan (Semua · ${state.items.length})</option>` +
      allUnits.map(u => `<option value="${Store.escapeHtml(u)}">${Store.escapeHtml(u)} (${counts[u] || 0})</option>`).join('');
    els.filterUnit.value = prevFilter;

    els.fieldUnit.innerHTML = `<option value="">-- Pilih Unit Ruangan --</option>` +
      allUnits.map(u => `<option value="${Store.escapeHtml(u)}">${Store.escapeHtml(u)}</option>`).join('');
  }

  function updateStatHighlights() {
    els.cardTotalFilter.classList.toggle('is-filtered', !state.kondisi && !state.kalibrasi);
    els.cardGoodFilter.classList.toggle('is-filtered', state.kondisi === 'Baik');
    els.cardBadFilter.classList.toggle('is-filtered', state.kondisi === 'Buruk');
    els.cardCalAlert.classList.toggle('is-filtered', state.kalibrasi === 'attention');
  }

  function updateStats() {
    const total = state.items.length;
    const totalQty = state.items.reduce((acc, i) => acc + (Number(i.jumlah) || 1), 0);
    const baik = state.items.filter(i => i.kondisi === 'Baik').length;
    const buruk = state.items.filter(i => i.kondisi === 'Buruk').length;

    let expired = 0;
    let soon = 0;
    const activeUnits = new Set();

    state.items.forEach(item => {
      if (item.namaUnit) activeUnits.add(item.namaUnit);
      const cal = Store.getCalibrationStatus(item.habisMasaKalibrasi, CALIBRATION_WARN_DAYS);
      if (cal.status === 'expired') expired++;
      else if (cal.status === 'soon') soon++;
    });

    els.statTotal.textContent = total.toLocaleString('id-ID');
    els.statTotalQty.textContent = `${totalQty.toLocaleString('id-ID')} unit di ${activeUnits.size} ruangan`;
    els.statBaik.textContent = baik.toLocaleString('id-ID');
    els.statBaikPct.textContent = total ? `${Math.round((baik / total) * 100)}% siap pakai` : '0% siap pakai';
    els.statBuruk.textContent = buruk.toLocaleString('id-ID');
    els.statBurukPct.textContent = total ? `${Math.round((buruk / total) * 100)}% perlu perbaikan` : '0% perlu perbaikan';
    els.statKalibrasi.textContent = (expired + soon).toLocaleString('id-ID');
    els.statKalibrasiDetail.textContent = `${expired} lewat, ${soon} mendekati`;

    els.emptyBanner.style.display = total === 0 ? 'flex' : 'none';
    updateStatHighlights();
  }

  function applyFilters() {
    const q = state.search.trim().toLowerCase();

    state.filtered = state.items.filter(item => {
      if (state.unit && item.namaUnit !== state.unit) return false;
      if (state.kondisi && item.kondisi !== state.kondisi) return false;

      if (state.kalibrasi) {
        const cal = Store.getCalibrationStatus(item.habisMasaKalibrasi, CALIBRATION_WARN_DAYS);
        if (state.kalibrasi === 'attention') {
          if (cal.status !== 'expired' && cal.status !== 'soon') return false;
        } else if (cal.status !== state.kalibrasi) {
          return false;
        }
      }

      if (q) {
        const hay = [
          item.namaAlat,
          item.kodeInventaris,
          item.merkType,
          item.noSeri,
          item.noAklAkd,
          item.singkatan,
          item.namaUnit,
          item.tahunPengadaan
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    updateStatHighlights();
    renderTable();
  }

  function renderTable() {
    const total = state.filtered.length;

    if (total === 0) {
      els.tableBody.innerHTML = '';
      els.emptyTableState.style.display = 'block';
      els.emptyTableMsg.textContent = state.items.length === 0
        ? 'Belum ada data. Silakan import file Excel inventaris atau klik "Tambah Alat".'
        : 'Tidak ada alat yang cocok dengan pencarian atau filter Anda.';
      els.paginationInfo.textContent = 'Menampilkan 0 data';
      els.paginationControls.innerHTML = '';
      els.checkAllPage.checked = false;
      updateSelectedButton();
      return;
    }

    els.emptyTableState.style.display = 'none';
    const startIdx = (state.page - 1) * state.pageSize;
    const endIdx = Math.min(startIdx + state.pageSize, total);
    const pageRows = state.filtered.slice(startIdx, endIdx);

    els.tableBody.innerHTML = pageRows.map(item => {
      const cal = Store.getCalibrationStatus(item.habisMasaKalibrasi, CALIBRATION_WARN_DAYS);
      let calBadgeClass = 'badge-neutral';
      if (cal.status === 'active') calBadgeClass = 'badge-good';
      else if (cal.status === 'soon') calBadgeClass = 'badge-warn';
      else if (cal.status === 'expired') calBadgeClass = 'badge-bad';

      const condBadge = item.kondisi === 'Buruk'
        ? '<span class="badge badge-bad">Buruk</span>'
        : '<span class="badge badge-good">Baik</span>';

      const checked = state.selectedIds.has(item.id) ? 'checked' : '';
      const qrPrintUrl = `cetak-stiker.html?kode=${encodeURIComponent(item.kodeInventaris)}`;

      return `<tr>
        <td class="col-check">
          <input type="checkbox" class="row-check" data-id="${Store.escapeHtml(item.id)}" ${checked} aria-label="Pilih ${Store.escapeHtml(item.namaAlat)}" />
        </td>
        <td class="col-no">${Store.escapeHtml(item.no)}</td>
        <td class="col-kode"><span class="code-badge">${Store.escapeHtml(item.kodeInventaris || '-')}</span></td>
        <td class="col-nama">
          <div class="item-title">${Store.escapeHtml(item.namaAlat)}</div>
          <div class="item-sub">${Store.escapeHtml(item.merkType || 'Merk/Type tidak tercatat')}</div>
        </td>
        <td class="col-unit"><span class="unit-tag">${Store.escapeHtml(item.namaUnit)}</span></td>
        <td class="col-jml"><strong>${Store.escapeHtml(item.jumlah)}</strong> <span class="item-sub">unit</span></td>
        <td class="col-seri">
          <div style="font-size:0.81rem; font-weight:600;">S/N: ${Store.escapeHtml(item.noSeri || '-')}</div>
          <div class="item-sub">AKL/AKD: ${Store.escapeHtml(item.noAklAkd || '-')}</div>
        </td>
        <td class="col-kondisi">${condBadge}</td>
        <td class="col-tahun">${Store.escapeHtml(item.tahunPengadaan || '-')}</td>
        <td class="col-kalibrasi">
          <button type="button" class="cal-quick-btn badge ${calBadgeClass}" data-id="${Store.escapeHtml(item.id)}" data-tip="Ubah tanggal kalibrasi" aria-label="Ubah tanggal kalibrasi ${Store.escapeHtml(item.namaAlat)}">
            <span>${Store.escapeHtml(cal.displayDate)}</span>
            <svg class="cal-edit-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          </button>
          <div class="item-sub">${Store.escapeHtml(cal.label)}</div>
        </td>
        <td class="col-aksi">
          <div class="table-actions">
            <a href="${qrPrintUrl}" class="action-chip qr" data-tip="Cetak QR" aria-label="Cetak QR">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4z"/></svg>
              <span class="action-label">Cetak QR</span>
            </a>
            <button type="button" class="action-chip edit btn-edit" data-id="${Store.escapeHtml(item.id)}" data-tip="Edit Data" aria-label="Edit Data">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              <span class="action-label">Edit</span>
            </button>
            <button type="button" class="action-chip del btn-del" data-id="${Store.escapeHtml(item.id)}" data-tip="Hapus" aria-label="Hapus">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
              <span class="action-label">Hapus</span>
            </button>
          </div>
        </td>
      </tr>`;
    }).join('');

    const allChecked = pageRows.length > 0 && pageRows.every(r => state.selectedIds.has(r.id));
    els.checkAllPage.checked = allChecked;

    els.paginationInfo.textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${total} alat`;
    renderPagination(Math.ceil(total / state.pageSize));
    updateSelectedButton();
  }

  function renderPagination(totalPages) {
    if (totalPages <= 1) {
      els.paginationControls.innerHTML = '';
      return;
    }
    let html = `<button type="button" class="btn btn-secondary btn-sm" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>&laquo;</button>`;
    const start = Math.max(1, state.page - 2);
    const end = Math.min(totalPages, state.page + 2);
    for (let p = start; p <= end; p++) {
      html += `<button type="button" class="btn ${p === state.page ? 'btn-primary' : 'btn-secondary'} btn-sm" data-page="${p}">${p}</button>`;
    }
    html += `<button type="button" class="btn btn-secondary btn-sm" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>&raquo;</button>`;
    els.paginationControls.innerHTML = html;
  }

  function updateSelectedButton() {
    const count = state.selectedIds.size;
    els.selectedCount.textContent = count;
    els.btnPrintSelected.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  function refreshAll() {
    populateUnitDropdowns();
    updateStats();
    applyFilters();
  }

  function persistAndRefresh(sourceLabel) {
    Store.saveLocal(state.items);
    if (sourceLabel) els.dataSourceInfo.textContent = sourceLabel;
    refreshAll();
  }

  // =========================================================================
  // Add / Edit Form & Kode Inventaris Auto-Generator
  // =========================================================================
  function clearFormErrors() {
    els.alkesForm.querySelectorAll('.form-group').forEach(g => g.classList.remove('has-error'));
  }

  function updateKodePreview(force = false) {
    if (!force && state.kodeManualOverride) return;
    const namaUnit = els.fieldUnit.value;
    const singkatan = els.fieldSingkatan.value;
    const no = els.fieldNo.value;
    const tahunPengadaan = els.fieldTahun.value;
    if (namaUnit || singkatan) {
      els.fieldKode.value = Store.generateKodeInventaris({ namaUnit, singkatan, no, tahunPengadaan });
    }
  }

  function getNextUnitNo(unitName) {
    const unitItems = state.items.filter(i => i.namaUnit === unitName);
    if (unitItems.length === 0) return 1;
    const maxNo = unitItems.reduce((m, i) => Math.max(m, parseInt(i.no, 10) || 0), 0);
    return maxNo + 1;
  }

  function openAddModal() {
    clearFormErrors();
    els.alkesModalTitle.textContent = 'Tambah Alat Kesehatan Baru';
    els.btnSaveAlkes.textContent = 'Simpan Data';
    els.fieldId.value = '';
    const defaultUnit = state.unit || Store.UNIT_SHEETS[0];
    els.fieldUnit.value = defaultUnit;
    els.fieldNo.value = getNextUnitNo(defaultUnit);
    els.fieldNama.value = '';
    els.fieldSingkatan.value = '';
    els.fieldTahun.value = new Date().getFullYear();
    els.fieldJumlah.value = 1;
    els.fieldMerk.value = '';
    els.fieldSeri.value = '';
    els.fieldAkl.value = '';
    els.fieldKondisi.value = 'Baik';
    els.fieldKalibrasi.value = '';
    state.kodeManualOverride = false;
    els.fieldKode.value = Store.generateKodeInventaris({
      namaUnit: defaultUnit,
      singkatan: 'ALK',
      no: els.fieldNo.value,
      tahunPengadaan: els.fieldTahun.value
    });
    openModal('alkesModal');
  }

  function openEditModal(id) {
    const item = state.items.find(i => i.id === id);
    if (!item) return;
    clearFormErrors();
    els.alkesModalTitle.textContent = 'Edit Data Alat Kesehatan';
    els.btnSaveAlkes.textContent = 'Simpan Perubahan';
    els.fieldId.value = item.id;
    els.fieldUnit.value = item.namaUnit;
    els.fieldNo.value = item.no || 1;
    els.fieldNama.value = item.namaAlat;
    els.fieldSingkatan.value = item.singkatan || Store.suggestSingkatan(item.namaAlat);
    els.fieldTahun.value = item.tahunPengadaan || '';
    els.fieldKode.value = item.kodeInventaris || '';
    els.fieldJumlah.value = item.jumlah || 1;
    els.fieldMerk.value = item.merkType || '';
    els.fieldSeri.value = item.noSeri || '';
    els.fieldAkl.value = item.noAklAkd || '';
    els.fieldKondisi.value = item.kondisi === 'Buruk' ? 'Buruk' : 'Baik';
    els.fieldKalibrasi.value = Store.parseFlexibleDate(item.habisMasaKalibrasi) || '';
    state.kodeManualOverride = true;
    openModal('alkesModal');
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    let valid = true;
    const editId = els.fieldId.value;
    const namaUnit = els.fieldUnit.value.trim();
    const no = parseInt(els.fieldNo.value, 10);
    const namaAlat = els.fieldNama.value.trim();
    const singkatan = els.fieldSingkatan.value.trim().toUpperCase();
    const tahunPengadaan = els.fieldTahun.value.trim();
    const kodeInventaris = els.fieldKode.value.trim().toUpperCase();
    const jumlah = parseInt(els.fieldJumlah.value, 10);

    if (!namaUnit) { document.getElementById('grpUnit').classList.add('has-error'); valid = false; }
    if (!no || no < 1) { document.getElementById('grpNo').classList.add('has-error'); valid = false; }
    if (!namaAlat) { document.getElementById('grpNama').classList.add('has-error'); valid = false; }
    if (!singkatan) { document.getElementById('grpSingkatan').classList.add('has-error'); valid = false; }
    if (!/^\d{4}$/.test(tahunPengadaan)) { document.getElementById('grpTahun').classList.add('has-error'); valid = false; }
    if (!jumlah || jumlah < 1) { document.getElementById('grpJumlah').classList.add('has-error'); valid = false; }

    if (!kodeInventaris) {
      document.getElementById('errKode').textContent = 'Kode inventaris wajib diisi.';
      document.getElementById('grpKode').classList.add('has-error');
      valid = false;
    } else {
      const duplicate = state.items.find(
        i => i.kodeInventaris.toUpperCase() === kodeInventaris && i.id !== editId
      );
      if (duplicate) {
        document.getElementById('errKode').textContent = `Kode "${kodeInventaris}" sudah dipakai oleh ${duplicate.namaAlat} (${duplicate.namaUnit}).`;
        document.getElementById('grpKode').classList.add('has-error');
        valid = false;
      }
    }

    if (!valid) return;

    const payload = Store.normalizeItem({
      id: editId || undefined,
      namaUnit,
      no,
      namaAlat,
      jumlah,
      merkType: els.fieldMerk.value.trim(),
      noSeri: els.fieldSeri.value.trim(),
      noAklAkd: els.fieldAkl.value.trim(),
      singkatan,
      kodeInventaris,
      kondisi: els.fieldKondisi.value,
      tahunPengadaan,
      habisMasaKalibrasi: els.fieldKalibrasi.value
    }, state.items.length);

    if (editId) {
      const idx = state.items.findIndex(i => i.id === editId);
      if (idx !== -1) state.items[idx] = payload;
      showToast(`Data "${payload.namaAlat}" diperbarui.`, 'success');
    } else {
      state.items.unshift(payload);
      showToast(`Alat "${payload.namaAlat}" ditambahkan.`, 'success');
    }

    closeModal('alkesModal');
    persistAndRefresh(`Tersimpan di browser (${state.items.length} alat)`);
  }

  // =========================================================================
  // Excel Import Handler (Replace vs Merge Confirmation)
  // =========================================================================
  function showImportSummary(result, extraNote) {
    const baik = result.items.filter(i => i.kondisi === 'Baik').length;
    const buruk = result.items.filter(i => i.kondisi === 'Buruk').length;

    const rowsHtml = result.sheetSummary.map(s => `
      <tr>
        <td><strong>${Store.escapeHtml(s.unit)}</strong></td>
        <td>${s.count} alat</td>
        <td><span class="badge ${s.status === 'OK' ? 'badge-good' : 'badge-warn'}">${Store.escapeHtml(s.status)}</span></td>
      </tr>
    `).join('');

    els.importSummaryBody.innerHTML = `
      <div class="alert-banner" style="margin-bottom:0.9rem;">
        <div>
          <strong>${result.items.length} alat</strong> terbaca dari <strong>${result.totalSheetsMatched} sheet unit</strong>
          (${baik} Baik, ${buruk} Buruk). ${extraNote ? `<div style="margin-top:0.25rem; color:var(--text-secondary);">${Store.escapeHtml(extraNote)}</div>` : ''}
        </div>
      </div>
      <div style="max-height:260px; overflow-y:auto; border:1px solid var(--border-subtle); border-radius:12px;">
        <table class="data-table">
          <thead><tr><th>Unit Sheet</th><th>Jumlah Data</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
    openModal('importModal');
  }

  function applyImportedItems(mode) {
    if (!state.pendingImport) return;
    const { result, fileName } = state.pendingImport;
    state.pendingImport = null;
    closeModal('importConfirmModal');

    let summaryNote = '';
    if (mode === 'merge') {
      const byKode = new Map();
      const merged = state.items.map((item, idx) => {
        const k = String(item.kodeInventaris || '').trim().toUpperCase();
        if (k) byKode.set(k, idx);
        return item;
      });

      let added = 0;
      let updated = 0;
      result.items.forEach(newItem => {
        const k = String(newItem.kodeInventaris || '').trim().toUpperCase();
        if (k && byKode.has(k)) {
          const existingIdx = byKode.get(k);
          merged[existingIdx] = { ...newItem, id: merged[existingIdx].id };
          updated++;
        } else {
          merged.push(newItem);
          if (k) byKode.set(k, merged.length - 1);
          added++;
        }
      });

      state.items = merged;
      summaryNote = `Digabungkan: ${added} alat baru ditambahkan, ${updated} kode diperbarui (total sekarang ${state.items.length} alat).`;
    } else {
      state.items = result.items;
      summaryNote = `Seluruh data diganti dengan isi file baru (${state.items.length} alat).`;
    }

    state.selectedIds.clear();
    state.page = 1;
    persistAndRefresh(`Diimport dari ${fileName} (${state.items.length} alat)`);
    showImportSummary(result, summaryNote);
  }

  async function handleExcelFile(file) {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const result = Excel.parseWorkbookBuffer(buf);
      if (result.items.length === 0) {
        showToast('Tidak ada data yang terbaca dari 20 sheet unit ruangan. Periksa format header Excel.', 'warn');
        return;
      }

      if (state.items.length > 0) {
        state.pendingImport = { result, fileName: file.name };
        els.importConfirmText.innerHTML =
          `Saat ini sudah ada <strong>${state.items.length} alat</strong> tersimpan. ` +
          `File <strong>${Store.escapeHtml(file.name)}</strong> berisi <strong>${result.items.length} alat</strong> dari ${result.totalSheetsMatched} sheet unit.<br><br>` +
          `Pilih <strong>Gabungkan (Tambah)</strong> agar data lama tetap aman, atau <strong>Ganti Semua</strong> untuk menimpa seluruh data.`;
        openModal('importConfirmModal');
      } else {
        state.items = result.items;
        state.selectedIds.clear();
        state.page = 1;
        persistAndRefresh(`Diimport dari ${file.name} (${result.items.length} alat)`);
        showImportSummary(result, 'Data berhasil disimpan ke browser.');
      }
    } catch (err) {
      console.error(err);
      showToast(`Gagal membaca file Excel: ${err.message}`, 'error');
    } finally {
      els.excelFileInput.value = '';
    }
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================
  function bindEvents() {
    bindPopoverEvents();
    bindFloatingTips();
    bindQuickCalEvents();

    els.searchInput.addEventListener('input', () => {
      state.search = els.searchInput.value;
      state.page = 1;
      applyFilters();
    });

    els.filterUnit.addEventListener('change', () => {
      state.unit = els.filterUnit.value;
      state.page = 1;
      applyFilters();
    });

    els.filterKondisi.addEventListener('change', () => {
      state.kondisi = els.filterKondisi.value;
      state.page = 1;
      applyFilters();
    });

    els.filterKalibrasi.addEventListener('change', () => {
      state.kalibrasi = els.filterKalibrasi.value;
      state.page = 1;
      applyFilters();
    });

    // Clickable 4 stat cards
    els.cardTotalFilter.addEventListener('click', () => {
      state.kondisi = '';
      state.kalibrasi = '';
      els.filterKondisi.value = '';
      els.filterKalibrasi.value = '';
      state.page = 1;
      applyFilters();
    });

    els.cardGoodFilter.addEventListener('click', () => {
      state.kondisi = state.kondisi === 'Baik' ? '' : 'Baik';
      els.filterKondisi.value = state.kondisi;
      state.page = 1;
      applyFilters();
    });

    els.cardBadFilter.addEventListener('click', () => {
      state.kondisi = state.kondisi === 'Buruk' ? '' : 'Buruk';
      els.filterKondisi.value = state.kondisi;
      state.page = 1;
      applyFilters();
    });

    els.cardCalAlert.addEventListener('click', () => {
      state.kalibrasi = state.kalibrasi === 'attention' ? '' : 'attention';
      els.filterKalibrasi.value = state.kalibrasi;
      state.page = 1;
      applyFilters();
    });

    els.btnResetFilter.addEventListener('click', () => {
      state.search = '';
      state.unit = '';
      state.kondisi = '';
      state.kalibrasi = '';
      els.searchInput.value = '';
      els.filterUnit.value = '';
      els.filterKondisi.value = '';
      els.filterKalibrasi.value = '';
      state.page = 1;
      applyFilters();
    });

    els.pageSizeSelect.addEventListener('change', () => {
      state.pageSize = parseInt(els.pageSizeSelect.value, 10) || 25;
      state.page = 1;
      renderTable();
    });

    els.paginationControls.addEventListener('click', e => {
      const btn = e.target.closest('button[data-page]');
      if (!btn || btn.disabled) return;
      state.page = parseInt(btn.dataset.page, 10);
      renderTable();
    });

    els.checkAllPage.addEventListener('change', () => {
      const startIdx = (state.page - 1) * state.pageSize;
      const pageRows = state.filtered.slice(startIdx, startIdx + state.pageSize);
      pageRows.forEach(r => {
        if (els.checkAllPage.checked) state.selectedIds.add(r.id);
        else state.selectedIds.delete(r.id);
      });
      renderTable();
    });

    els.tableBody.addEventListener('change', e => {
      if (!e.target.classList.contains('row-check')) return;
      const id = e.target.dataset.id;
      if (e.target.checked) state.selectedIds.add(id);
      else state.selectedIds.delete(id);
      updateSelectedButton();
    });

    els.tableBody.addEventListener('click', e => {
      hideFloatingTip();
      const calBtn = e.target.closest('.cal-quick-btn');
      if (calBtn) {
        e.stopPropagation();
        openCalQuickPopover(calBtn.dataset.id, calBtn);
        return;
      }
      const editBtn = e.target.closest('.btn-edit');
      if (editBtn) {
        openEditModal(editBtn.dataset.id);
        return;
      }
      const delBtn = e.target.closest('.btn-del');
      if (delBtn) {
        const item = state.items.find(i => i.id === delBtn.dataset.id);
        if (!item) return;
        if (confirm(`Hapus alat "${item.namaAlat}" (${item.kodeInventaris}) dari unit ${item.namaUnit}?`)) {
          state.items = state.items.filter(i => i.id !== item.id);
          state.selectedIds.delete(item.id);
          persistAndRefresh(`Tersimpan di browser (${state.items.length} alat)`);
          showToast('Data alat dihapus.', 'success');
        }
      }
    });

    els.btnPrintSelected.addEventListener('click', () => {
      const selectedKodes = state.items
        .filter(i => state.selectedIds.has(i.id))
        .map(i => i.kodeInventaris);
      sessionStorage.setItem('rsud_print_selection', JSON.stringify(selectedKodes));
      window.location.href = 'cetak-stiker.html?selection=session';
    });

    els.btnAddAlkes.addEventListener('click', openAddModal);
    els.btnImportExcel.addEventListener('click', () => els.excelFileInput.click());
    els.btnBannerImport.addEventListener('click', () => els.excelFileInput.click());
    els.excelFileInput.addEventListener('change', e => handleExcelFile(e.target.files[0]));

    els.btnImportReplace.addEventListener('click', () => applyImportedItems('replace'));
    els.btnImportMerge.addEventListener('click', () => applyImportedItems('merge'));

    els.btnLoadSample.addEventListener('click', () => {
      state.items = Store.getSampleData();
      persistAndRefresh('Data contoh dimuat (5 alat contoh). Import Excel untuk data asli RSU dr. Suyudi.');
      showToast('5 data contoh berhasil dimuat.', 'success');
    });

    els.btnExportExcel.addEventListener('click', () => {
      if (state.items.length === 0) {
        showToast('Tidak ada data untuk diexport.', 'warn');
        return;
      }
      Excel.exportToExcel(state.items);
      showToast(`Seluruh ${state.items.length} data diexport ke Excel (20 sheet).`, 'success');
    });

    // Modal form listeners & auto-generator
    els.fieldUnit.addEventListener('change', () => {
      if (!els.fieldId.value && els.fieldUnit.value) {
        els.fieldNo.value = getNextUnitNo(els.fieldUnit.value);
      }
      updateKodePreview();
    });
    els.fieldNama.addEventListener('input', () => {
      if (!els.fieldId.value && !state.kodeManualOverride) {
        els.fieldSingkatan.value = Store.suggestSingkatan(els.fieldNama.value);
        updateKodePreview();
      }
    });
    els.fieldSingkatan.addEventListener('input', () => updateKodePreview());
    els.fieldNo.addEventListener('input', () => updateKodePreview());
    els.fieldTahun.addEventListener('input', () => updateKodePreview());
    els.fieldKode.addEventListener('input', () => { state.kodeManualOverride = true; });
    els.btnAutoKode.addEventListener('click', () => {
      state.kodeManualOverride = false;
      updateKodePreview(true);
    });
    els.alkesForm.addEventListener('submit', handleFormSubmit);

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
  }

  // =========================================================================
  // Initialize
  // =========================================================================
  async function init() {
    window.AppleSelect?.enhanceAll();
    bindEvents();
    const loaded = await Store.loadInventory();
    state.items = loaded.items;

    if (state.items.length === 0) {
      const autoExcel = await Excel.tryAutoFetchExcel();
      if (autoExcel && autoExcel.items.length > 0) {
        state.items = autoExcel.items;
        Store.saveLocal(state.items);
        els.dataSourceInfo.textContent = `Auto-import dari Excel: ${state.items.length} alat (${autoExcel.totalSheetsMatched} unit ruangan)`;
        showImportSummary(autoExcel, 'Data otomatis dimuat dari file Excel.');
      } else {
        els.dataSourceInfo.textContent = 'Belum ada data inventaris — silakan import file Excel';
      }
    } else if (loaded.source === 'json') {
      els.dataSourceInfo.textContent = `Dimuat dari data-alkes.json (${state.items.length} alat)`;
    } else {
      els.dataSourceInfo.textContent = `${state.items.length} alat tersimpan`;
    }

    refreshAll();
  }

  init();
})();
