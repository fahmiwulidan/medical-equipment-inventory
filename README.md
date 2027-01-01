<div align="center">

  <h1>Medical Equipment Inventory - RSU dr. Suyudi</h1>
  <p><b>Sistem Inventaris Alat Kesehatan, Pemantauan Kalibrasi, dan Cetak Stiker QR Berbasis Web</b></p>

  [![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
  [![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
  [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
  [![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](./LICENSE)

  <br />

  [Laporkan Bug](https://github.com/fahmiwulidan/medical-equipment-inventory/issues) •
  [Minta Fitur](https://github.com/fahmiwulidan/medical-equipment-inventory/issues)

</div>

---

## Ringkasan Proyek

**Medical Equipment Inventory (Inventaris Alkes - RSU dr. Suyudi Paciran, Lamongan)** adalah aplikasi inventaris alat kesehatan berbasis web yang dirancang untuk mempermudah pendataan aset medis lintas ruangan, pemantauan kondisi perangkat, pelacakan masa berlaku kalibrasi, serta pencetakan label stiker QR siap tempel.

Aplikasi ini dilengkapi alur autentikasi akses, fitur impor dan ekspor data Excel, pencetakan stiker QR massal berukuran `6 × 4 cm` pada kertas A4, serta pintasan pelaporan melalui WhatsApp.

> [!NOTE]
> Proyek ini dibangun menggunakan arsitektur frontend statis modular (HTML5, CSS3, Vanilla JavaScript) dengan penyimpanan data awal pada `data-alkes.json` serta skrip utilitas Node.js (`.mjs`) untuk membantu pengolahan impor Excel dan konfigurasi akses.

---

## Teknologi Utama

| Layer | Teknologi | Deskripsi |
| :--- | :--- | :--- |
| **Structure** | HTML5 | Semantik markup multi-halaman untuk login, dashboard, detail alat, dan cetak QR |
| **Styling** | CSS3 | Desain antarmuka bersih dan responsif (`style.css` & `login.css`) |
| **Client Logic** | JavaScript (ES6+) | Pengelolaan data inventaris, filter, autentikasi, impor Excel, dan cetak stiker QR |
| **Data & Scripts** | JSON & Node.js (`.mjs`) | Penyimpanan dataset alat (`data-alkes.json`) serta skrip CLI impor & pengaturan akses |

---

## Fitur Unggulan

- **Dashboard Ringkasan Statistik** — Kartu pemantauan real-time untuk Total Alat & Unit lintas ruangan (20 ruangan / 446 alat / 832 unit pada dataset awal), Kondisi Baik, Kondisi Buruk, serta alat yang Perlu Kalibrasi (status lewat maupun mendekati jatuh tempo).
- **Manajemen Data Alat Kesehatan (CRUD)** — Penambahan, tampilan detail (`detail.html`), penyuntingan, dan penghapusan data lengkap meliputi Kode Inventaris, Nama Alat & Merk/Type, Unit Ruangan, Jumlah, Nomor Seri, AKL/AKD, Kondisi, Tahun, dan Tanggal Habis Kalibrasi.
- **Pencarian & Filter Multi-Kriteria** — Pencarian cepat berdasarkan nama alat, kode, merk, atau nomor seri yang dipadukan dengan filter Unit Ruangan, Kondisi, status Kalibrasi, serta tombol Reset.
- **Import & Export Excel** — Integrasi impor dan ekspor data spreadsheet langsung dari dashboard maupun melalui skrip utilitas `scripts/import-excel.mjs`.
- **Cetak Stiker QR Kertas A4** — Alur 2 langkah (`cetak-stiker.html`): pemilihan unit ruangan/alat secara fleksibel (`Pilih Tampil`, `Pilih 1 Unit`, atau centang manual), pratinjau label ukuran grid `6 × 4 cm`, serta tombol cetak dan kosongkan antrean.
- **Halaman Login & Proteksi Akses** — Sistem autentikasi terpisah melalui `login.html` yang didukung konfigurasi kredensial lokal (`scripts/setup-access.mjs`).
- **Pintasan Integrasi WhatsApp** — Tombol aksi mengambang (floating button) untuk memudahkan akses pelaporan dan komunikasi langsung dari aplikasi.

---

## Struktur Direktori

```text
medical-equipment-inventory/
├── css/
│   ├── login.css              # Styling halaman autentikasi login
│   └── style.css              # Styling utama dashboard, tabel, & halaman cetak QR
├── js/
│   ├── alkes-store.js         # Pengelolaan penyimpanan & manipulasi state data alkes
│   ├── apple-select.js        # Komponen dropdown select kustom
│   ├── auth-credentials.js    # Data/konfigurasi kredensial akses lokal
│   ├── auth.js                # Logika verifikasi & proteksi sesi autentikasi
│   ├── cetak-stiker.js        # Logika pemilihan alat, pratinjau grid, & cetak QR A4
│   ├── dashboard.js           # Logika statistik, pencarian, filter, & tabel utama
│   ├── detail.js              # Logika tampilan halaman detail alat kesehatan
│   ├── excel-importer.js      # Modul pembacaan & impor berkas Excel di browser
│   └── login.js               # Logika interaksi formulir login
├── scripts/
│   ├── import-excel.mjs       # Skrip Node.js untuk mengonversi/impor data Excel
│   └── setup-access.mjs       # Skrip Node.js untuk konfigurasi akses autentikasi
├── cetak-stiker.html          # Halaman alur pilih alat, preview, & cetak stiker QR
├── data-alkes.json            # Dataset utama inventaris alat kesehatan
├── detail.html                # Halaman informasi detail masing-masing alat
├── index.html                 # Halaman utama dashboard daftar alat kesehatan
├── login.html                 # Halaman login pengguna
├── LICENSE                    # Berkas lisensi open-source proyek
└── README.md                  # Dokumentasi utama repositori
```

---

## Panduan Memulai

### 1. Kloning Repositori
```bash
git clone [https://github.com/fahmiwulidan/medical-equipment-inventory.git](https://github.com/fahmiwulidan/medical-equipment-inventory.git)
cd medical-equipment-inventory
```

### 2. Pengaturan Akses & Data (Opsional)
Apabila ingin mengatur ulang kredensial akses lokal atau memperbarui `data-alkes.json` dari berkas Excel menggunakan Node.js:
```bash
# Konfigurasi akses login
node scripts/setup-access.mjs

# Impor data dari Excel (sesuaikan dengan berkas sumber)
node scripts/import-excel.mjs
```

> [!IMPORTANT]
> Pastikan berkas kredensial lokal seperti `js/auth-credentials.js` tidak diunggah ke repositori publik dengan informasi sensitif asli. Gunakan `.gitignore` apabila diperlukan.

### 3. Jalankan Secara Lokal
Karena aplikasi memuat data dari berkas `data-alkes.json`, jalankan melalui server HTTP lokal seperti ekstensi **Live Server** di VS Code atau menggunakan perintah berikut:

```bash
npx live-server
```

Kemudian buka alamat lokal yang ditampilkan pada browser (mulai dari `login.html` atau `index.html`).

---

## Lisensi

Proyek ini dilindungi di bawah lisensi **MIT**. Lihat berkas [LICENSE](./LICENSE) untuk informasi selengkapnya.

---

<div align="center">
  <sub>Dikembangkan dengan ❤️ oleh <a href="https://github.com/fahmiwulidan">Fahmi Wulidan</a></sub>
</div>
