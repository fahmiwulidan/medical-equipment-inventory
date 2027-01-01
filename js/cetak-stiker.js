/**
 * Generator & Cetak Stiker QR Code — RSU dr. Suyudi
 */
(function () {
  'use strict';

  const Store = window.AlkesStore;

  const state = {
    items: [],
    filtered: [],
    selectedIds: new Set(),
    unit: '',
    search: '',
    size: 'standard'
  };

  const els = {
    unitFilter: document.getElementById('unitFilter'),
    searchAlkes: document.getElementById('searchAlkes'),
    selectorList: document.getElementById('selectorList'),
    btnSelectVisible: document.getElementById('btnSelectVisible'),
    btnSelectUnitAll: document.getElementById('btnSelectUnitAll'),
    btnClearAll: document.getElementById('btnClearAll'),
    btnPrint: document.getElementById('btnPrint'),
    printBadgeCount: document.getElementById('printBadgeCount'),
    stickerSize: document.getElementById('stickerSize'),
    previewMeta: document.getElementById('previewMeta'),
    layoutTag: document.getElementById('layoutTag'),
    emptyStickerState: document.getElementById('emptyStickerState'),
    stickersGrid: document.getElementById('stickersGrid')
  };

  function buildQrUrl(item) {
    const kode = encodeURIComponent(item.kodeInventaris || '');
    const fallback = encodeURIComponent(Store.encodeFallbackPayload(item));
    const isLocalFile = window.location.protocol === 'file:' || !window.location.origin || window.location.origin === 'null';
    if (isLocalFile) {
      return `detail.html?kode=${kode}&d=${fallback}`;
    }
    const dir = window.location.pathname.replace(/\/[^/]*$/, '');
    return `${window.location.origin}${dir}/detail.html?kode=${kode}&d=${fallback}`;
  }

  function populateUnits() {
    const units = [...new Set([
      ...Store.UNIT_SHEETS,
      ...state.items.map(i => i.namaUnit).filter(Boolean)
    ])];
    els.unitFilter.innerHTML = '<option value="">Semua Unit Ruangan</option>' +
      units.map(u => {
        const count = state.items.filter(i => i.namaUnit === u).length;
        return `<option value="${Store.escapeHtml(u)}">${Store.escapeHtml(u)} (${count})</option>`;
      }).join('');
  }

  function applyFilter() {
    const q = state.search.trim().toLowerCase();
    state.filtered = state.items.filter(item => {
      if (state.unit && item.namaUnit !== state.unit) return false;
      if (q) {
        const hay = `${item.namaAlat} ${item.kodeInventaris} ${item.merkType} ${item.namaUnit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    renderSelectorList();
  }

  function renderSelectorList() {
    if (state.items.length === 0) {
      els.selectorList.innerHTML = `<div style="padding:1.25rem; text-align:center; font-size:0.85rem; color:var(--text-muted);">
        Data inventaris masih kosong. Silakan import Excel di <a href="index.html" style="color:var(--teal-700); font-weight:700; text-decoration:underline;">Dashboard</a>.
      </div>`;
      return;
    }
    if (state.filtered.length === 0) {
      els.selectorList.innerHTML = `<div style="padding:1.25rem; text-align:center; font-size:0.85rem; color:var(--text-muted);">
        Tidak ada alat sesuai pencarian/unit.
      </div>`;
      return;
    }

    els.selectorList.innerHTML = state.filtered.map(item => {
      const checked = state.selectedIds.has(item.id) ? 'checked' : '';
      return `<label class="selector-item">
        <input type="checkbox" class="sel-chk" data-id="${Store.escapeHtml(item.id)}" ${checked} />
        <div style="min-width:0; flex:1;">
          <div style="font-size:0.84rem; font-weight:700; color:var(--text-primary);">${Store.escapeHtml(item.namaAlat)}</div>
          <div style="display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap; margin-top:0.2rem;">
            <span class="code-badge" style="font-size:0.7rem; padding:0.1rem 0.35rem;">${Store.escapeHtml(item.kodeInventaris)}</span>
            <span class="unit-tag" style="font-size:0.68rem;">${Store.escapeHtml(item.namaUnit)}</span>
          </div>
        </div>
      </label>`;
    }).join('');
  }

  function renderStickers() {
    const selectedItems = state.items.filter(i => state.selectedIds.has(i.id));
    const count = selectedItems.length;

    els.printBadgeCount.textContent = count;
    els.btnPrint.disabled = count === 0;

    if (count === 0) {
      els.emptyStickerState.style.display = 'block';
      els.stickersGrid.innerHTML = '';
      els.previewMeta.textContent = 'Belum ada stiker dipilih.';
      return;
    }

    els.emptyStickerState.style.display = 'none';
    const perPage = state.size === 'large' ? 10 : 18;
    const estPages = Math.ceil(count / perPage);
    els.previewMeta.textContent = `${count} stiker siap cetak (estimasi ${estPages} lembar A4).`;
    els.stickersGrid.className = state.size === 'large' ? 'stickers-grid size-large' : 'stickers-grid';
    els.layoutTag.textContent = state.size === 'large' ? 'Grid 8.5 × 5 cm' : 'Grid 6 × 4 cm';

    els.stickersGrid.innerHTML = '';

    selectedItems.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'sticker-card';
      const calDisplay = Store.formatDateID(item.habisMasaKalibrasi);

      card.innerHTML = `
        <div class="sticker-header">INVENTARIS ALKES - RSU dr. SUYUDI</div>
        <div class="sticker-body">
          <div class="sticker-qr-col">
            <div class="sticker-qr-box" id="qr-box-${idx}"></div>
            <span class="sticker-unit-pill">${Store.escapeHtml(item.namaUnit)}</span>
          </div>
          <div class="sticker-info-col">
            <div class="sticker-name" title="${Store.escapeHtml(item.namaAlat)}">${Store.escapeHtml(item.namaAlat)}</div>
            <div class="sticker-code">${Store.escapeHtml(item.kodeInventaris || '-')}</div>
            <div class="sticker-meta">
              <div><strong>Unit:</strong> ${Store.escapeHtml(item.namaUnit)}</div>
              <div><strong>Tahun:</strong> ${Store.escapeHtml(item.tahunPengadaan || '-')}</div>
              <div><strong>Kalibrasi:</strong> ${Store.escapeHtml(calDisplay)}</div>
            </div>
          </div>
        </div>
      `;

      els.stickersGrid.appendChild(card);

      const qrContainer = card.querySelector(`#qr-box-${idx}`);
      if (window.QRCode) {
        new window.QRCode(qrContainer, {
          text: buildQrUrl(item),
          width: 148,
          height: 148,
          colorDark: '#0f172a',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.M
        });
      }
    });
  }

  function bindEvents() {
    els.unitFilter.addEventListener('change', () => {
      state.unit = els.unitFilter.value;
      applyFilter();
    });

    els.searchAlkes.addEventListener('input', () => {
      state.search = els.searchAlkes.value;
      applyFilter();
    });

    els.selectorList.addEventListener('change', e => {
      if (!e.target.classList.contains('sel-chk')) return;
      const id = e.target.dataset.id;
      if (e.target.checked) state.selectedIds.add(id);
      else state.selectedIds.delete(id);
      renderStickers();
    });

    els.btnSelectVisible.addEventListener('click', () => {
      state.filtered.forEach(i => state.selectedIds.add(i.id));
      renderSelectorList();
      renderStickers();
    });

    els.btnSelectUnitAll.addEventListener('click', () => {
      const targetUnit = state.unit || els.unitFilter.value;
      if (!targetUnit) {
        alert('Pilih unit ruangan di dropdown terlebih dahulu untuk memilih 1 unit penuh.');
        return;
      }
      state.items.filter(i => i.namaUnit === targetUnit).forEach(i => state.selectedIds.add(i.id));
      renderSelectorList();
      renderStickers();
    });

    els.btnClearAll.addEventListener('click', () => {
      state.selectedIds.clear();
      renderSelectorList();
      renderStickers();
    });

    els.stickerSize.addEventListener('change', () => {
      state.size = els.stickerSize.value;
      renderStickers();
    });

    els.btnPrint.addEventListener('click', () => {
      window.print();
    });
  }

  async function init() {
    window.AppleSelect?.enhanceAll();
    const loaded = await Store.loadInventory();
    state.items = loaded.items;

    // Pre-select from URL query or dashboard session
    const params = new URLSearchParams(window.location.search);
    if (params.get('selection') === 'session') {
      try {
        const kodes = JSON.parse(sessionStorage.getItem('rsud_print_selection') || '[]');
        const kodeSet = new Set(kodes.map(k => String(k).toLowerCase()));
        state.items.forEach(i => {
          if (kodeSet.has(String(i.kodeInventaris).toLowerCase())) state.selectedIds.add(i.id);
        });
      } catch (e) { /* ignore */ }
    } else if (params.get('kode')) {
      const found = Store.findByKode(state.items, params.get('kode'));
      if (found) state.selectedIds.add(found.id);
    }

    populateUnits();
    bindEvents();
    applyFilter();
    renderStickers();
  }

  init();
})();

