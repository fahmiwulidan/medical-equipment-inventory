/**
 * SheetJS (xlsx.js) Importer & Exporter — RSU dr. Suyudi
 * Membaca seluruh 20 sheet unit ruangan beserta konversi centang Wingdings "ü"
 */
(function (global) {
  'use strict';

  const TARGET_SHEETS = global.AlkesStore.UNIT_SHEETS;

  function cleanHeader(val) {
    return String(val ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function isWingdingsCheck(val) {
    if (val === null || val === undefined) return false;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val === 1;
    const s = String(val).trim();
    if (!s) return false;
    // "ü" (U+00FC) is Wingdings checkmark, plus common alternatives
    return (
      s === 'ü' ||
      s === '\u00fc' ||
      s === 'þ' ||
      s === '✓' ||
      s === '✔' ||
      s === '√' ||
      s === '☑' ||
      /^(v|x|1|ya|yes|true|ok|cek|baik|buruk)$/i.test(s)
    );
  }

  /**
   * Detect header row & column indices in a 2D sheet array.
   */
  function detectColumns(rows) {
    const maxScan = Math.min(rows.length, 25);
    for (let r = 0; r < maxScan; r++) {
      const row = rows[r] || [];
      const nextRow = rows[r + 1] || [];
      const joined = row.map(cleanHeader).join(' | ');

      if (
        (joined.includes('nama alat') || joined.includes('nama barang')) &&
        (joined.includes('kode') || joined.includes('merk') || joined.includes('jumlah') || joined.includes('no'))
      ) {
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

          // Handle Kondisi -> Baik / Buruk (single-row or merged two-row subheaders)
          if (h2 === 'baik' || h1 === 'baik') cols.baik = c;
          if (h2 === 'buruk' || h1 === 'buruk') cols.buruk = c;
          if (h1 === 'kondisi' && h2 !== 'baik' && h2 !== 'buruk') {
            cols.kondisiSingle = c;
          }
        }

        // Check if row r+1 is a subheader row (e.g. Baik / Buruk under merged Kondisi)
        const hasSubHeader = nextRow.some(cell => {
          const ch = cleanHeader(cell);
          return ch === 'baik' || ch === 'buruk';
        });

        // If Kondisi was merged across 2 cols and subheaders were detected on nextRow
        if (cols.baik !== undefined && cols.buruk === undefined) {
          for (let c = cols.baik + 1; c < maxCol; c++) {
            if (cleanHeader(nextRow[c]) === 'buruk' || cleanHeader(row[c]) === 'buruk') {
              cols.buruk = c;
              break;
            }
          }
        }

        return {
          headerRowIndex: r,
          dataStartIndex: hasSubHeader ? r + 2 : r + 1,
          cols
        };
      }
    }
    return null;
  }

  /**
   * Parse an XLSX ArrayBuffer using SheetJS (XLSX global).
   * Returns { items, sheetSummary, totalSheetsMatched }
   */
  function parseWorkbookBuffer(arrayBuffer) {
    if (!global.XLSX) {
      throw new Error('Library SheetJS (XLSX) belum dimuat.');
    }

    const wb = global.XLSX.read(arrayBuffer, {
      type: 'array',
      cellDates: true,
      raw: false
    });

    // Also read raw values to ensure Excel serials / Wingdings characters aren't lost
    const wbRaw = global.XLSX.read(arrayBuffer, {
      type: 'array',
      cellDates: false,
      raw: true
    });

    const items = [];
    const sheetSummary = [];
    const normalizedTargetMap = new Map(
      TARGET_SHEETS.map(name => [name.trim().toUpperCase(), name])
    );

    wb.SheetNames.forEach(actualSheetName => {
      const key = actualSheetName.trim().toUpperCase();
      const canonicalUnit = normalizedTargetMap.get(key);
      if (!canonicalUnit) return;

      const sheet = wb.Sheets[actualSheetName];
      const sheetRaw = wbRaw.Sheets[actualSheetName];
      const rows = global.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const rawRows = global.XLSX.utils.sheet_to_json(sheetRaw, { header: 1, defval: '' });

      const detected = detectColumns(rows);
      if (!detected) {
        sheetSummary.push({ unit: canonicalUnit, sheetName: actualSheetName, count: 0, status: 'Header tidak ditemukan' });
        return;
      }

      const { dataStartIndex, cols } = detected;
      let count = 0;

      for (let r = dataStartIndex; r < rows.length; r++) {
        const row = rows[r] || [];
        const rawRow = rawRows[r] || [];

        const namaAlat = String(row[cols.namaAlat] ?? '').trim();
        if (!namaAlat) continue;
        if (/^(total|jumlah|mengetahui|kepala|penanggung|catatan|keterangan)/i.test(namaAlat)) continue;

        const noVal = cols.no !== undefined ? row[cols.no] : count + 1;
        const jumlahRaw = cols.jumlah !== undefined ? rawRow[cols.jumlah] ?? row[cols.jumlah] : 1;
        const jumlah = Math.max(1, parseInt(jumlahRaw, 10) || 1);
        const merkType = cols.merkType !== undefined ? String(row[cols.merkType] ?? '').trim() : '';
        const noSeri = cols.noSeri !== undefined ? String(row[cols.noSeri] ?? '').trim() : '';
        const noAklAkd = cols.noAklAkd !== undefined ? String(row[cols.noAklAkd] ?? '').trim() : '';
        const singkatan = cols.singkatan !== undefined ? String(row[cols.singkatan] ?? '').trim() : '';
        const kodeInventaris = cols.kodeInventaris !== undefined ? String(row[cols.kodeInventaris] ?? '').trim() : '';
        const tahunPengadaan = cols.tahunPengadaan !== undefined ? String(rawRow[cols.tahunPengadaan] ?? row[cols.tahunPengadaan] ?? '').trim() : '';

        // Calibration date: prefer rawRow for serial date or formatted string
        const calFormatted = cols.habisMasaKalibrasi !== undefined ? row[cols.habisMasaKalibrasi] : '';
        const calRaw = cols.habisMasaKalibrasi !== undefined ? rawRow[cols.habisMasaKalibrasi] : '';
        const habisMasaKalibrasi =
          global.AlkesStore.parseFlexibleDate(calRaw) ||
          global.AlkesStore.parseFlexibleDate(calFormatted) ||
          String(calFormatted || calRaw || '').trim();

        // Kondisi from Wingdings "ü", checkmark "✓", "v", "x", or "Baik"/"Buruk" text
        let kondisi = 'Baik';
        const baikCell = cols.baik !== undefined ? (rawRow[cols.baik] ?? row[cols.baik] ?? '') : '';
        const burukCell = cols.buruk !== undefined ? (rawRow[cols.buruk] ?? row[cols.buruk] ?? '') : '';
        const baikStr = String(baikCell).trim();
        const burukStr = String(burukCell).trim();

        if (/buruk|rusak/i.test(baikStr) || isWingdingsCheck(burukCell)) {
          kondisi = 'Buruk';
        } else if (/baik/i.test(burukStr) || isWingdingsCheck(baikCell)) {
          kondisi = 'Baik';
        } else if (cols.kondisiSingle !== undefined) {
          const singleVal = String(row[cols.kondisiSingle] ?? '').trim();
          kondisi = /buruk|rusak/i.test(singleVal) ? 'Buruk' : 'Baik';
        }

        const item = global.AlkesStore.normalizeItem({
          namaUnit: canonicalUnit,
          no: noVal || (count + 1),
          namaAlat,
          jumlah,
          merkType,
          noSeri,
          noAklAkd,
          singkatan,
          kodeInventaris,
          kondisi,
          tahunPengadaan,
          habisMasaKalibrasi
        }, items.length);

        items.push(item);
        count++;
      }

      sheetSummary.push({ unit: canonicalUnit, sheetName: actualSheetName, count, status: 'OK' });
    });

    return {
      items,
      sheetSummary,
      totalSheetsMatched: sheetSummary.length
    };
  }

  /**
   * Auto-attempt to fetch ./DATA INVENTARIS ALKES RSU dr. SUYUDI.xlsx if hosted via HTTP
   */
  async function tryAutoFetchExcel() {
    if (!global.XLSX) return null;
    try {
      const encodedName = encodeURIComponent('DATA INVENTARIS ALKES RSU dr. SUYUDI.xlsx');
      const res = await fetch(`./${encodedName}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      return parseWorkbookBuffer(buf);
    } catch (e) {
      return null;
    }
  }

  /**
   * Export inventory items into a multi-sheet .xlsx workbook matching the 20 unit structure.
   */
  function exportToExcel(items, filename = 'DATA INVENTARIS ALKES RSU dr. SUYUDI - EXPORT.xlsx') {
    if (!global.XLSX) {
      alert('Library SheetJS (XLSX) belum termuat.');
      return;
    }
    const wb = global.XLSX.utils.book_new();
    const unitsInUse = [...new Set([
      ...TARGET_SHEETS,
      ...items.map(i => i.namaUnit).filter(Boolean)
    ])];

    unitsInUse.forEach(unit => {
      const unitItems = items.filter(i => i.namaUnit === unit);
      if (unitItems.length === 0 && !TARGET_SHEETS.includes(unit)) return;

      const sheetData = [
        ['INVENTARIS ALAT KESEHATAN - RSU dr. SUYUDI'],
        [`UNIT RUANGAN: ${unit}`],
        [],
        [
          'No.', 'Nama Alat', 'Jumlah', 'Merk/Type', 'No.Seri',
          'NO. AKL / AKD', 'Singkatan', 'Kode Inventaris',
          'Baik', 'Buruk', 'Tahun Pengadaan', 'Habis Masa Kalibrasi'
        ]
      ];

      unitItems.forEach((item, idx) => {
        sheetData.push([
          item.no || idx + 1,
          item.namaAlat,
          item.jumlah,
          item.merkType,
          item.noSeri,
          item.noAklAkd,
          item.singkatan,
          item.kodeInventaris,
          item.kondisi === 'Baik' ? 'ü' : '',
          item.kondisi === 'Buruk' ? 'ü' : '',
          item.tahunPengadaan,
          item.habisMasaKalibrasi
        ]);
      });

      const ws = global.XLSX.utils.aoa_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 6 }, { wch: 34 }, { wch: 8 }, { wch: 24 }, { wch: 18 },
        { wch: 26 }, { wch: 12 }, { wch: 20 }, { wch: 7 }, { wch: 7 },
        { wch: 16 }, { wch: 20 }
      ];
      global.XLSX.utils.book_append_sheet(wb, ws, unit.slice(0, 31));
    });

    global.XLSX.writeFile(wb, filename);
  }

  /**
   * Unduh Template Excel (.xlsx) resmi berisi 20 sheet unit ruangan
   * beserta 2 baris contoh pengisian di sheet pertama (IGD).
   */
  function downloadTemplateExcel(filename = 'TEMPLATE INVENTARIS ALKES RSU dr. SUYUDI.xlsx') {
    if (!global.XLSX) {
      alert('Library SheetJS (XLSX) belum termuat.');
      return;
    }
    const wb = global.XLSX.utils.book_new();
    const headers = [
      'No.', 'Nama Alat', 'Jumlah', 'Merk/Type', 'No. Seri',
      'NO. AKL/AKD', 'Singkatan', 'Kode Inventaris',
      'Baik', 'Buruk', 'Tahun Pengadaan', 'Habis Masa Kalibrasi'
    ];

    TARGET_SHEETS.forEach((unit, idx) => {
      const sheetData = [
        ['TEMPLATE INVENTARIS ALAT KESEHATAN - RSU dr. SUYUDI'],
        [`UNIT RUANGAN: ${unit}`],
        [],
        headers
      ];

      if (idx === 0) {
        sheetData.push([
          1, 'Patient Monitor 5 Parameter (Contoh)', 2, 'Mindray uMEC 12', 'SN-2024-001',
          'KEMENKES RI AKL 20502113424', 'PM', 'IGD/PM/01/24',
          '✓', '', 2024, '2027-06-15'
        ]);
        sheetData.push([
          2, 'Suction Pump Portable (Contoh)', 1, 'GEA YX-930D', 'SN-2022-014',
          'KEMENKES RI AKD 20903120115', 'SP', 'IGD/SP/02/22',
          '', '✓', 2022, '2026-08-20'
        ]);
      }

      const ws = global.XLSX.utils.aoa_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 6 }, { wch: 36 }, { wch: 8 }, { wch: 22 }, { wch: 18 },
        { wch: 28 }, { wch: 12 }, { wch: 20 }, { wch: 8 }, { wch: 8 },
        { wch: 16 }, { wch: 22 }
      ];
      global.XLSX.utils.book_append_sheet(wb, ws, unit.slice(0, 31));
    });

    global.XLSX.writeFile(wb, filename);
  }

  /**
   * Export items to static data-alkes.json (download or File System Access API)
   */
  async function exportToJsonFile(items, filename = 'data-alkes.json') {
    const jsonStr = JSON.stringify(items, null, 2);
    if (global.showSaveFilePicker) {
      try {
        const handle = await global.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: 'JSON File',
            accept: { 'application/json': ['.json'] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(jsonStr);
        await writable.close();
        return 'saved-picker';
      } catch (err) {
        if (err.name === 'AbortError') return 'cancelled';
      }
    }

    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return 'downloaded';
  }

  global.AlkesExcel = {
    parseWorkbookBuffer,
    tryAutoFetchExcel,
    exportToExcel,
    downloadTemplateExcel,
    exportToJsonFile,
    isWingdingsCheck
  };
})(window);

