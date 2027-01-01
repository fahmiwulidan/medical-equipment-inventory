/**
 * Script Import Otomatis Excel -> data-alkes.json (RSU dr. Suyudi)
 * Jalankan:
 *   npm install xlsx
 *   node scripts/import-excel.mjs
 * (atau lewatkan path file excel: node scripts/import-excel.mjs "DATA INVENTARIS ALKES RSU dr. SUYUDI.xlsx")
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let XLSX;
try {
  XLSX = require('xlsx');
} catch {
  console.error('Error: Package "xlsx" belum terpasang.');
  console.error('Jalankan terlebih dahulu: npm install xlsx');
  console.error('Atau buka index.html di browser dan klik "Import Excel (.xlsx)" lalu "Export JSON".');
  process.exit(1);
}

const UNIT_SHEETS = [
  'IGD', 'VK', 'NEO', 'RI 2', 'RI 3', 'RI 4', 'OK', 'ICU', 'HD',
  'POLI S.', 'POLI U.', 'POLI VAKSIN', 'POLI RH.', 'POLI GIGI',
  'LAB', 'RAD', 'FARM', 'CSSD', 'END', 'LINTCH'
];

const ID_MONTHS = {
  januari: 1, jan: 1, februari: 2, feb: 2, pebruari: 2, maret: 3, mar: 3,
  april: 4, apr: 4, mei: 5, may: 5, juni: 6, jun: 6, juli: 7, jul: 7,
  agustus: 8, agu: 8, agt: 8, aug: 8, september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10, oct: 10, november: 11, nov: 11, nop: 11,
  desember: 12, des: 12, dec: 12
};

const pad2 = n => String(parseInt(n, 10) || 1).padStart(2, '0');

function toISODate(y, m, d) {
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
}

function parseFlexibleDate(raw) {
  if (raw === null || raw === undefined) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return toISODate(raw.getFullYear(), raw.getMonth() + 1, raw.getDate());
  }
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      return toISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
  }
  const str = String(raw).trim();
  if (!str || str === '-' || /^belum|tidak|none|n\/a$/i.test(str)) return null;

  let m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) return toISODate(Number(m[1]), Number(m[2]), Number(m[3]));

  m = str.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    return toISODate(year, Number(m[2]), Number(m[1]));
  }

  m = str.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (m && ID_MONTHS[m[2].toLowerCase()]) {
    return toISODate(Number(m[3]), ID_MONTHS[m[2].toLowerCase()], Number(m[1]));
  }

  m = str.match(/^([a-zA-Z]+)\s+(\d{4})$/);
  if (m && ID_MONTHS[m[1].toLowerCase()]) {
    const mon = ID_MONTHS[m[1].toLowerCase()];
    const lastDay = new Date(Number(m[2]), mon, 0).getDate();
    return toISODate(Number(m[2]), mon, lastDay);
  }
  return null;
}

const cleanHeader = val => String(val ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

function isWingdingsCheck(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  const s = String(val).trim();
  if (!s) return false;
  return s === 'ü' || s === '\u00fc' || s === 'þ' || s === '✓' || s === '✔' || s === '√' || s === '☑' || /^(v|x|1|ya|yes|true|ok|cek|baik|buruk)$/i.test(s);
}

function detectColumns(rows) {
  const maxScan = Math.min(rows.length, 25);
  for (let r = 0; r < maxScan; r++) {
    const row = rows[r] || [];
    const nextRow = rows[r + 1] || [];
    const joined = row.map(cleanHeader).join(' | ');
    if ((joined.includes('nama alat') || joined.includes('nama barang')) && (joined.includes('kode') || joined.includes('merk') || joined.includes('jumlah') || joined.includes('no'))) {
      const cols = {};
      const maxCol = Math.max(row.length, nextRow.length);
      for (let c = 0; c < maxCol; c++) {
        const h1 = cleanHeader(row[c]);
        const h2 = cleanHeader(nextRow[c]);
        const h = h1 || h2;
        if (cols.no === undefined && /^(no\.?|nomor)$/.test(h)) cols.no = c;
        else if (cols.namaAlat === undefined && (h.includes('nama alat') || h.includes('nama barang'))) cols.namaAlat = c;
        else if (cols.jumlah === undefined && (h === 'jumlah' || h === 'jml' || h === 'qty')) cols.jumlah = c;
        else if (cols.merkType === undefined && (h.includes('merk') || h.includes('type') || h.includes('tipe'))) cols.merkType = c;
        else if (cols.noSeri === undefined && (h.includes('seri') || h === 's/n' || h === 'sn')) cols.noSeri = c;
        else if (cols.noAklAkd === undefined && (h.includes('akl') || h.includes('akd'))) cols.noAklAkd = c;
        else if (cols.singkatan === undefined && h.includes('singkatan')) cols.singkatan = c;
        else if (cols.kodeInventaris === undefined && (h.includes('kode inventaris') || h.includes('kode alat') || h === 'kode')) cols.kodeInventaris = c;
        else if (cols.tahunPengadaan === undefined && (h.includes('tahun') || h.includes('pengadaan'))) cols.tahunPengadaan = c;
        else if (cols.habisMasaKalibrasi === undefined && h.includes('kalibrasi')) cols.habisMasaKalibrasi = c;
        if (h2 === 'baik' || h1 === 'baik') cols.baik = c;
        if (h2 === 'buruk' || h1 === 'buruk') cols.buruk = c;
        if (h1 === 'kondisi' && h2 !== 'baik' && h2 !== 'buruk') cols.kondisiSingle = c;
      }
      const hasSubHeader = nextRow.some(cell => ['baik', 'buruk'].includes(cleanHeader(cell)));
      if (cols.baik !== undefined && cols.buruk === undefined) {
        for (let c = cols.baik + 1; c < maxCol; c++) {
          if (cleanHeader(nextRow[c]) === 'buruk' || cleanHeader(row[c]) === 'buruk') {
            cols.buruk = c;
            break;
          }
        }
      }
      return { dataStartIndex: hasSubHeader ? r + 2 : r + 1, cols };
    }
  }
  return null;
}

const inputPath = path.resolve(process.cwd(), process.argv[2] || 'DATA INVENTARIS ALKES RSU dr. SUYUDI.xlsx');
const outputPath = path.resolve(process.cwd(), 'data-alkes.json');

if (!fs.existsSync(inputPath)) {
  console.error(`File Excel tidak ditemukan: ${inputPath}`);
  process.exit(1);
}

const buf = fs.readFileSync(inputPath);
const wb = XLSX.read(buf, { type: 'buffer', cellDates: true, raw: false });
const wbRaw = XLSX.read(buf, { type: 'buffer', cellDates: false, raw: true });

const targetMap = new Map(UNIT_SHEETS.map(s => [s.trim().toUpperCase(), s]));
const items = [];

for (const sheetName of wb.SheetNames) {
  const unit = targetMap.get(sheetName.trim().toUpperCase());
  if (!unit) continue;

  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
  const rawRows = XLSX.utils.sheet_to_json(wbRaw.Sheets[sheetName], { header: 1, defval: '' });
  const detected = detectColumns(rows);

  if (!detected) {
    console.warn(`[SKIP] Sheet "${sheetName}": header tidak terdeteksi.`);
    continue;
  }

  let unitCount = 0;
  for (let r = detected.dataStartIndex; r < rows.length; r++) {
    const row = rows[r] || [];
    const rawRow = rawRows[r] || [];
    const { cols } = detected;

    const namaAlat = String(row[cols.namaAlat] ?? '').trim();
    if (!namaAlat || /^(total|jumlah|mengetahui|kepala|penanggung|catatan)/i.test(namaAlat)) continue;

    const noVal = cols.no !== undefined ? row[cols.no] : unitCount + 1;
    const jumlahRaw = cols.jumlah !== undefined ? (rawRow[cols.jumlah] ?? row[cols.jumlah]) : 1;
    const jumlah = Math.max(1, parseInt(jumlahRaw, 10) || 1);
    const merkType = cols.merkType !== undefined ? String(row[cols.merkType] ?? '').trim() : '';
    const noSeri = cols.noSeri !== undefined ? String(row[cols.noSeri] ?? '').trim() : '';
    const noAklAkd = cols.noAklAkd !== undefined ? String(row[cols.noAklAkd] ?? '').trim() : '';
    const singkatan = cols.singkatan !== undefined ? String(row[cols.singkatan] ?? '').trim().toUpperCase() : '';
    const tahunPengadaan = cols.tahunPengadaan !== undefined ? String(rawRow[cols.tahunPengadaan] ?? row[cols.tahunPengadaan] ?? '').trim() : '';
    let kodeInventaris = cols.kodeInventaris !== undefined ? String(row[cols.kodeInventaris] ?? '').trim() : '';
    if (!kodeInventaris) {
      const u = unit.toUpperCase().replace(/\./g, '').replace(/\s+/g, '');
      const s = singkatan || namaAlat.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ALK';
      const yr = tahunPengadaan.slice(-2) || String(new Date().getFullYear()).slice(-2);
      kodeInventaris = `${u}/${s}/${pad2(noVal || unitCount + 1)}/${yr}`;
    }

    let kondisi = 'Baik';
    const baikCell = cols.baik !== undefined ? (rawRow[cols.baik] || row[cols.baik]) : '';
    const burukCell = cols.buruk !== undefined ? (rawRow[cols.buruk] || row[cols.buruk]) : '';
    if (isWingdingsCheck(burukCell)) kondisi = 'Buruk';
    else if (isWingdingsCheck(baikCell)) kondisi = 'Baik';
    else if (cols.kondisiSingle !== undefined) {
      kondisi = /buruk|rusak/i.test(String(row[cols.kondisiSingle] ?? '')) ? 'Buruk' : 'Baik';
    }

    const calFormatted = cols.habisMasaKalibrasi !== undefined ? row[cols.habisMasaKalibrasi] : '';
    const calRaw = cols.habisMasaKalibrasi !== undefined ? rawRow[cols.habisMasaKalibrasi] : '';
    const habisMasaKalibrasi = parseFlexibleDate(calRaw) || parseFlexibleDate(calFormatted) || String(calFormatted || calRaw || '').trim();

    items.push({
      id: `${kodeInventaris}__${items.length}`,
      namaUnit: unit,
      no: Number.isNaN(Number(noVal)) ? (unitCount + 1) : Number(noVal),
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
      updatedAt: new Date().toISOString()
    });
    unitCount++;
  }
  console.log(`[OK] ${unit.padEnd(12)} : ${unitCount} alat`);
}

fs.writeFileSync(outputPath, JSON.stringify(items, null, 2), 'utf8');
console.log(`\nSelesai! Total ${items.length} alat disimpan ke ${outputPath}`);

