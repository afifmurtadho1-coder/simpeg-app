# Panduan Setup SIMPEG

## Langkah 1: Setup Database Supabase

### A. Buat Project Baru
1. Buka https://app.supabase.com
2. Login dengan akun Anda
3. Klik "New Project"
4. Pilih Organization
5. Isi:
   - Project name: `simpeg`
   - Database password: (buat password kuat)
   - Region: Southeast Asia (Singapore)
6. Klik "Create new project"
7. Tunggu 1-2 menit sampai project siap

### B. Jalankan SQL Migration
1. Di dashboard Supabase, klik "SQL Editor" di sidebar kiri
2. Klik "New query"
3. Copy seluruh isi file `supabase/migrations/001_initial_schema.sql`
4. Paste ke SQL Editor
5. Klik "Run" (tombol hijau di pojok kanan bawah)
6. Pastikan tidak ada error

### C. Verifikasi Tabel
1. Klik "Table Editor" di sidebar
2. Pastikan ada tabel:
   - `pegawai`
   - `profiles`
   - `notifications`

## Langkah 2: Setup Aplikasi

### A. Install Dependencies
```bash
cd simpeg-app
npm install
```

### B. Setup Environment Variables
File `.env` sudah tersedia dengan konfigurasi Supabase Anda:
```env
VITE_SUPABASE_URL=https://pboygwojzexqdycscznm.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Jika Anda ingin menggunakan project Supabase sendiri, update file `.env` dengan URL dan anon key dari project Anda.

### C. Jalankan Aplikasi
```bash
npm run dev
```

Buka browser di `http://localhost:5173`

## Langkah 3: Buat Admin Pertama

### A. Register User Pertama
1. Buka halaman login di browser
2. Klik link untuk register (atau langsung ke halaman login)
3. Isi form register dengan email dan password
4. Submit

### B. Jadikan Admin
1. Buka Supabase Dashboard
2. Klik "Table Editor" > "profiles"
3. Cari user yang baru dibuat
4. Klik row tersebut
5. Ubah kolom `role` dari "user" menjadi "admin"
6. Klik "Save"

### C. Login
1. Kembali ke aplikasi
2. Login dengan email dan password yang sudah didaftarkan
3. Sekarang Anda memiliki akses admin penuh!

## Langkah 4: Tambah Data Pegawai

### A. Manual
1. Login sebagai admin
2. Klik menu "Data Pegawai" di sidebar
3. Klik tombol "Tambah Pegawai"
4. Isi semua field
5. Klik "Simpan"

### B. Import Excel
1. Siapkan file Excel dengan format:
   ```
   No | Nama | NIP | Jabatan | Golongan Lama | Pangkat Lama | ...
   ```
2. Klik tombol "Import Excel"
3. Pilih file Excel
4. Data akan otomatis terimport

### Format Excel
Download template Excel dari aplikasi atau buat dengan kolom:
- No
- Nama
- NIP
- Jabatan
- Golongan Lama
- Pangkat Lama
- TMT Golongan Lama (DD/MM/YYYY)
- Golongan Baru
- Pangkat Baru
- TMT Golongan Baru (DD/MM/YYYY)
- Status Kenaikan (belum_waktunya/akan_naik/sudah_naik/ditangguhkan)
- Rekomendasi Naik (Ya/Tidak)
- Status (aktif/nonaktif/pensiun)
- TMT Kenaikan Pangkat (DD/MM/YYYY)
- Satuan Kerja
- Unit Utama

## Langkah 5: Manajemen User (Admin Only)

1. Login sebagai admin
2. Klik menu "Manajemen User" di sidebar
3. Anda bisa:
   - **Tambah User**: Klik "Tambah User", isi form
   - **Ubah Role**: Pilih role di dropdown (admin/user)
   - **Hapus User**: Klik ikon trash

## Troubleshooting

### Error: "Invalid API key"
- Pastikan VITE_SUPABASE_ANON_KEY di .env sudah benar
- Restart aplikasi: `Ctrl+C` lalu `npm run dev`

### Error: "Permission denied"
- Pastikan SQL migration sudah dijalankan
- Pastikan RLS policies sudah dibuat

### Error: "Table does not exist"
- Jalankan ulang SQL migration di SQL Editor

### Tidak bisa login
- Pastikan user sudah terdaftar di Authentication > Users
- Pastikan profile sudah ada di tabel profiles

### Import Excel gagal
- Pastikan format tanggal benar (DD/MM/YYYY atau YYYY-MM-DD)
- Pastikan tidak ada kolom kosong pada baris data
- Pastikan NIP unik (tidak duplikat)

## Fitur yang Tersedia

✅ **Dashboard**
- Notifikasi pegawai yang akan naik pangkat dalam 3 bulan
- Statistik: Total pegawai, yang akan naik, bulan ini
- Filter berdasarkan satuan kerja, unit utama, golongan
- Export notifikasi ke Excel

✅ **Data Pegawai**
- CRUD lengkap dengan 18 field
- Import/Export Excel
- Filter dan search
- Pagination

✅ **Manajemen User**
- Role-based access (Admin/User)
- Admin bisa menambah/mengelola user
- User hanya bisa melihat data (read-only)

## Teknis

**Tech Stack:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- Supabase (backend + auth + database)
- SheetJS (Excel handling)
- Lucide React (icons)

**Database Schema:**
- PostgreSQL via Supabase
- Row Level Security (RLS) enabled
- Auto-generated profiles on signup

**Security:**
- JWT-based authentication
- Role-based access control
- RLS policies untuk proteksi data
