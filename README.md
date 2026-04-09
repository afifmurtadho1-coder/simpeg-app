# SIMPEG - Sistem Informasi Pegawai

Aplikasi web untuk manajemen data pegawai dan notifikasi kenaikan pangkat dengan React + Supabase.

## Fitur Utama

✅ **Autentikasi & RBAC**
- Login dengan email/password
- Role: Admin (full access) & User (read-only)
- Admin dapat menambah/mengelola user lain

✅ **Manajemen Pegawai (CRUD)**
- Form lengkap: No, Nama, NIP, Jabatan, Golongan Lama/Baru, Pangkat, TMT, Status, Rekomendasi, Satuan Kerja, Unit Utama
- Validasi data
- Pagination dan search

✅ **Dashboard Notifikasi**
- Tampilkan pegawai yang akan naik pangkat dalam 3 bulan ke depan
- Hitung otomatis sisa hari dari TMT Kenaikan Pangkat
- Visualisasi dengan badge warna (merah: <30 hari, oranye: <60 hari, kuning: <90 hari)

✅ **Import/Export Excel**
- Export seluruh data pegawai ke Excel
- Import data dari Excel (bulk insert)
- Template Excel otomatis

✅ **Filter & Search**
- Filter berdasarkan: Satuan Kerja, Unit Utama, Golongan, Status
- Search by Nama/NIP

## Setup Database Supabase

### 1. Buat Project Baru
1. Buka [Supabase Dashboard](https://app.supabase.com)
2. Klik "New Project"
3. Isi nama project dan password database
4. Tunggu project selesai dibuat

### 2. Jalankan SQL Migration
1. Buka SQL Editor di Supabase Dashboard
2. Copy isi file `supabase/migrations/001_initial_schema.sql`
3. Paste ke SQL Editor
4. Klik "Run"

### 3. Setup Environment Variables
Buat file `.env` di root project:
```env
VITE_SUPABASE_URL=https://pboygwojzexqdycscznm.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBib3lnd29qemV4cWR5Y3Njem5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4NTQ4NDYsImV4cCI6MjA4NjQzMDg0Nn0.E-HrUH1HHi5TnfgscmU6jhkUbLwJ0pnct7MD8yMFMqc
```

### 4. Buat User Admin Pertama
Setelah aplikasi berjalan:
1. Buka halaman login
2. Klik "Hubungi admin untuk registrasi" atau langsung daftar
3. Sign up dengan email dan password
4. Buka Supabase Dashboard > Table Editor > profiles
5. Edit user yang baru dibuat, ubah role menjadi "admin"

## Menjalankan Aplikasi

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev

# Build untuk production
npm run build
```

Aplikasi akan berjalan di `http://localhost:5173`

## Struktur Folder

```
simpeg-app/
├── src/
│   ├── components/     # UI components
│   ├── contexts/       # React contexts (Auth)
│   ├── lib/           # Supabase client & functions
│   ├── pages/         # Halaman (Login, Dashboard, Pegawai, Users)
│   ├── types/         # TypeScript types
│   └── App.tsx        # Main app with routing
├── supabase/
│   └── migrations/    # SQL migrations
└── README.md
```

## Format Excel untuk Import

Aplikasi mendukung import data dari Excel dengan kolom berikut:
- No
- Nama
- NIP
- Jabatan
- Golongan Lama
- Pangkat Lama
- TMT Golongan Lama (format: DD/MM/YYYY atau YYYY-MM-DD)
- Golongan Baru
- Pangkat Baru
- TMT Golongan Baru (format: DD/MM/YYYY atau YYYY-MM-DD)
- Status Kenaikan (belum_waktunya/akan_naik/sudah_naik/ditangguhkan)
- Rekomendasi Naik (Ya/Tidak)
- Status (aktif/nonaktif/pensiun)
- TMT Kenaikan Pangkat (format: DD/MM/YYYY atau YYYY-MM-DD)
- Satuan Kerja
- Unit Utama

## Teknologi

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Excel:** SheetJS (xlsx)
- **Icons:** Lucide React
- **Routing:** React Router DOM

## Lisensi

MIT License
