/**
 * Sistem Inventaris Alat Kesehatan (Alkes) — RSU dr. Suyudi
 * Shared Store, Data Normalization, Calibration Status, & QR Fallback Helpers
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'rsud_suyudi_alkes_v1';
  const SETTINGS_KEY = 'rsud_suyudi_settings_v1';

  const UNIT_SHEETS = [
    'IGD', 'VK', 'NEO', 'RI 2', 'RI 3', 'RI 4', 'OK', 'ICU', 'HD',
    'POLI S.', 'POLI U.', 'POLI VAKSIN', 'POLI RH.', 'POLI GIGI',
    'LAB', 'RAD', 'FARM', 'CSSD', 'END', 'LINTCH'
  ];

  const DEFAULT_SETTINGS = {
    whatsappIpsrs: '6285719916327',
    hospitalName: 'RSU dr. Suyudi',
    calibrationWarnDays: 30
  };

  const ID_MONTHS = {
    januari: 1, jan: 1,
    februari: 2, feb: 2, pebruari: 2,
    maret: 3, mar: 3,
    april: 4, apr: 4,
    mei: 5, may: 5,
    juni: 6, jun: 6,
    juli: 7, jul: 7,
    agustus: 8, agu: 8, agt: 8, aug: 8,
    september: 9, sep: 9, sept: 9,
    oktober: 10, okt: 10, oct: 10,
    november: 11, nov: 11, nop: 11,
    desember: 12, des: 12, dec: 12
  };

  function pad2(n) {
    const num = parseInt(n, 10);
    if (Number.isNaN(num)) return String(n || '01').padStart(2, '0');
    return String(num).padStart(2, '0');
  }

  function unitToCode(unitName) {
    if (!unitName) return 'UNIT';
    return String(unitName)
      .trim()
      .toUpperCase()
      .replace(/\./g, '')
      .replace(/\s+/g, '');
  }

  function suggestSingkatan(namaAlat) {
    if (!namaAlat) return '';
    const cleaned = String(namaAlat)
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, ' ')
      .trim();
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    if (words.length === 1) return words[0].slice(0, 5);
    return words.slice(0, 4).map(w => w[0]).join('');
  }

  /**
   * Generate Kode Inventaris format: UNIT/SINGKATAN/NO/TAHUN
   * Contoh: HD/ECG/01/20
   */
  function generateKodeInventaris({ namaUnit, singkatan, no, tahunPengadaan }) {
    const u = unitToCode(namaUnit) || 'UNIT';
    const s = (singkatan || 'ALK')
      .toString()
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    const n = pad2(no || 1);
    const yrStr = String(tahunPengadaan || new Date().getFullYear()).trim();
    const yr2 = yrStr.length >= 2 ? yrStr.slice(-2) : pad2(yrStr);
    return `${u}/${s}/${n}/${yr2}`;
  }

  /**
   * Parse various date formats into YYYY-MM-DD or return null if non-date text.
   */
  function parseFlexibleDate(raw) {
    if (raw === null || raw === undefined) return null;
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
      return toISODate(raw.getFullYear(), raw.getMonth() + 1, raw.getDate());
    }

    // Excel serial number (e.g. 45678)
    if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
      const utcDays = Math.floor(raw - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      if (!Number.isNaN(d.getTime())) {
        return toISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      }
    }

    const str = String(raw).trim();
    if (!str || str === '-' || /^belum|tidak|none|n\/a$/i.test(str)) return null;

    // YYYY-MM-DD or YYYY/MM/DD
    let m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (m) {
      return toISODate(Number(m[1]), Number(m[2]), Number(m[3]));
    }

    // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
    m = str.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
    if (m) {
      let year = Number(m[3]);
      if (year < 100) year += 2000;
      return toISODate(year, Number(m[2]), Number(m[1]));
    }

    // DD Month YYYY (Indonesian or English)
    m = str.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
    if (m) {
      const mon = ID_MONTHS[m[2].toLowerCase()];
      if (mon) return toISODate(Number(m[3]), mon, Number(m[1]));
    }

    // Month YYYY -> last day of that month
    m = str.match(/^([a-zA-Z]+)\s+(\d{4})$/);
    if (m) {
      const mon = ID_MONTHS[m[1].toLowerCase()];
      if (mon) {
        const lastDay = new Date(Number(m[2]), mon, 0).getDate();
        return toISODate(Number(m[2]), mon, lastDay);
      }
    }

    // YYYY only -> 31 Dec YYYY
    m = str.match(/^(\d{4})$/);
    if (m) {
      return toISODate(Number(m[1]), 12, 31);
    }

    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return toISODate(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
    }
    return null;
  }

  function toISODate(y, m, d) {
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
  }

  function formatDateID(raw) {
    const iso = parseFlexibleDate(raw);
    if (!iso) return raw ? String(raw) : '-';
    const [y, m, d] = iso.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${pad2(d)} ${months[m - 1]} ${y}`;
  }

  /**
   * Evaluate calibration status relative to today.
   * Returns { status: 'active'|'soon'|'expired'|'none', label, diffDays, isoDate, displayDate }
   */
  function getCalibrationStatus(rawDate, warnDays = 30) {
    const iso = parseFlexibleDate(rawDate);
    if (!iso) {
      return {
        status: 'none',
        label: rawDate && String(rawDate).trim() && String(rawDate).trim() !== '-' ? String(rawDate) : 'Belum Diatur',
        diffDays: null,
        isoDate: null,
        displayDate: rawDate ? String(rawDate) : '-'
      };
    }

    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = iso.split('-').map(Number);
    const targetUtc = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((targetUtc - todayUtc) / 86400000);
    const displayDate = formatDateID(iso);

    if (diffDays < 0) {
      return {
        status: 'expired',
        label: `Kadaluarsa · ${Math.abs(diffDays)} hr lalu`,
        diffDays,
        isoDate: iso,
        displayDate
      };
    }
    if (diffDays <= warnDays) {
      return {
        status: 'soon',
        label: diffDays === 0 ? 'Habis Hari Ini' : `Mendekati · ${diffDays} hr lagi`,
        diffDays,
        isoDate: iso,
        displayDate
      };
    }
    return {
      status: 'active',
      label: `Aktif · ${diffDays} hr lagi`,
      diffDays,
      isoDate: iso,
      displayDate
    };
  }

  function normalizeItem(raw, index = 0) {
    const namaUnit = String(raw.namaUnit || raw['Nama Unit'] || '').trim();
    const no = raw.no !== undefined && raw.no !== '' ? raw.no : (index + 1);
    const namaAlat = String(raw.namaAlat || raw['Nama Alat'] || '').trim();
    const jumlah = Math.max(1, parseInt(raw.jumlah || raw['Jumlah'] || 1, 10) || 1);
    const merkType = String(raw.merkType || raw['Merk/Type'] || '').trim();
    const noSeri = String(raw.noSeri || raw['No.Seri'] || '').trim();
    const noAklAkd = String(raw.noAklAkd || raw['NO. AKL / AKD'] || '').trim();
    const singkatan = String(raw.singkatan || raw['Singkatan'] || suggestSingkatan(namaAlat)).trim().toUpperCase();
    const tahunPengadaan = String(raw.tahunPengadaan || raw['Tahun Pengadaan'] || '').trim();
    let kodeInventaris = String(raw.kodeInventaris || raw['Kode Inventaris'] || '').trim();
    if (!kodeInventaris && namaUnit && namaAlat) {
      kodeInventaris = generateKodeInventaris({ namaUnit, singkatan, no, tahunPengadaan });
    }
    let kondisi = String(raw.kondisi || raw['Kondisi'] || 'Baik').trim();
    if (/buruk|rusak/i.test(kondisi)) kondisi = 'Buruk';
    else if (/baik/i.test(kondisi)) kondisi = 'Baik';
    else kondisi = 'Baik';

    const rawCal = raw.habisMasaKalibrasi ?? raw['Habis Masa Kalibrasi'] ?? '';
    const parsedCal = parseFlexibleDate(rawCal);
    const habisMasaKalibrasi = parsedCal || String(rawCal || '').trim();

    return {
      id: raw.id || `${kodeInventaris || 'ALK'}__${index}_${Math.random().toString(36).slice(2, 6)}`,
      namaUnit,
      no: Number.isNaN(Number(no)) ? no : Number(no),
      namaAlat,
      jumlah,
      merkType,
      noSeri,
      noAklAkd,
      singkatan,
      kodeInventaris,
      kondisi,
      tahunPengadaan,
      habisMasaKalibrasi,
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveLocal(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (e) {
      console.error('Gagal menyimpan ke localStorage:', e);
      return false;
    }
  }

  function getSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (e) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...getSettings(), ...settings }));
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchStaticJson() {
    try {
      const res = await fetch('./data-alkes.json', { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (Array.isArray(data)) return data.map((item, idx) => normalizeItem(item, idx));
      if (data && Array.isArray(data.items)) return data.items.map((item, idx) => normalizeItem(item, idx));
      return null;
    } catch (e) {
      // Expected when opened directly via file:// protocol
      return null;
    }
  }

  /**
   * Load data prioritizing localStorage, falling back to data-alkes.json.
   * Returns { items: Array, source: 'localStorage'|'json'|'empty' }
   */
  async function loadInventory() {
    const local = loadLocal();
    if (local && local.length > 0) {
      return { items: local, source: 'localStorage' };
    }
    const jsonItems = await fetchStaticJson();
    if (jsonItems && jsonItems.length > 0) {
      saveLocal(jsonItems);
      return { items: jsonItems, source: 'json' };
    }
    return { items: local || [], source: 'empty' };
  }

  function findByKode(items, kode) {
    if (!kode) return null;
    const target = String(kode).trim().toLowerCase();
    return items.find(i => String(i.kodeInventaris || '').trim().toLowerCase() === target) || null;
  }

  /**
   * Compact URL-safe base64 encoding for QR fallback payload
   */
  function encodeFallbackPayload(item) {
    const compact = {
      u: item.namaUnit || '',
      n: item.namaAlat || '',
      j: item.jumlah || 1,
      m: item.merkType || '',
      s: item.noSeri || '',
      a: item.noAklAkd || '',
      k: item.kodeInventaris || '',
      c: item.kondisi === 'Buruk' ? 0 : 1,
      t: item.tahunPengadaan || '',
      cal: item.habisMasaKalibrasi || ''
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeFallbackPayload(encoded) {
    if (!encoded) return null;
    try {
      let b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      return normalizeItem({
        namaUnit: obj.u,
        namaAlat: obj.n,
        jumlah: obj.j,
        merkType: obj.m,
        noSeri: obj.s,
        noAklAkd: obj.a,
        kodeInventaris: obj.k,
        kondisi: obj.c === 0 ? 'Buruk' : 'Baik',
        tahunPengadaan: obj.t,
        habisMasaKalibrasi: obj.cal
      });
    } catch (e) {
      return null;
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getSampleData() {
    const sample = [
      {
        namaUnit: 'IGD', no: 1, namaAlat: 'Patient Monitor 5 Parameter', jumlah: 2,
        merkType: 'Mindray iMEC 12', noSeri: 'SN-IGD-88210', noAklAkd: 'KEMENKES RI AKL 20502910441',
        singkatan: 'PM', kodeInventaris: 'IGD/PM/01/22', kondisi: 'Baik',
        tahunPengadaan: '2022', habisMasaKalibrasi: '2027-06-15'
      },
      {
        namaUnit: 'HD', no: 1, namaAlat: 'Electrocardiograph (ECG) 12 Channel', jumlah: 1,
        merkType: 'Fukuda Denshi FX-8222', noSeri: 'FD-2020-1142', noAklAkd: 'KEMENKES RI AKL 20502811023',
        singkatan: 'ECG', kodeInventaris: 'HD/ECG/01/20', kondisi: 'Baik',
        tahunPengadaan: '2020', habisMasaKalibrasi: '2026-12-28'
      },
      {
        namaUnit: 'ICU', no: 3, namaAlat: 'Ventilator ICU Dewasa/Pediatrik', jumlah: 1,
        merkType: 'Dräger Savina 300', noSeri: 'DRG-441982', noAklAkd: 'KEMENKES RI AKL 20403912881',
        singkatan: 'VENT', kodeInventaris: 'ICU/VENT/03/21', kondisi: 'Buruk',
        tahunPengadaan: '2021', habisMasaKalibrasi: '2025-11-10'
      },
      {
        namaUnit: 'OK', no: 2, namaAlat: 'Mesin Anastesi Modular', jumlah: 1,
        merkType: 'GE Carestation 620', noSeri: 'GE-AN-77401', noAklAkd: 'KEMENKES RI AKL 20403019942',
        singkatan: 'ANST', kodeInventaris: 'OK/ANST/02/23', kondisi: 'Baik',
        tahunPengadaan: '2023', habisMasaKalibrasi: '2027-09-20'
      },
      {
        namaUnit: 'LAB', no: 4, namaAlat: 'Hematology Analyzer 5-Diff', jumlah: 1,
        merkType: 'Sysmex XN-550', noSeri: 'SYS-992014', noAklAkd: 'KEMENKES RI AKL 20205914420',
        singkatan: 'HEMA', kodeInventaris: 'LAB/HEMA/04/21', kondisi: 'Baik',
        tahunPengadaan: '2021', habisMasaKalibrasi: '2026-10-05'
      }
    ];
    return sample.map((item, idx) => normalizeItem(item, idx));
  }

  global.AlkesStore = {
    STORAGE_KEY,
    UNIT_SHEETS,
    DEFAULT_SETTINGS,
    pad2,
    unitToCode,
    suggestSingkatan,
    generateKodeInventaris,
    parseFlexibleDate,
    formatDateID,
    getCalibrationStatus,
    normalizeItem,
    loadLocal,
    saveLocal,
    getSettings,
    saveSettings,
    fetchStaticJson,
    loadInventory,
    findByKode,
    encodeFallbackPayload,
    decodeFallbackPayload,
    escapeHtml,
    getSampleData
  };
})(window);

