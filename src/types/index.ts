export interface Pegawai {
  id: string;
  no: number;
  nama: string;
  nip: string;
  jabatan: string;
  golongan_lama: string;
  pangkat_lama: string;
  tmt_golongan_lama: string;
  golongan_baru: string;
  pangkat_baru: string;
  tmt_golongan_baru: string;
  status_kenaikan_pangkat: 'akan_naik' | 'sudah_naik' | 'belum_waktunya' | 'ditangguhkan';
  rekomendasi_naik: boolean;
  status: 'aktif' | 'nonaktif' | 'pensiun';
  tmt_kenaikan_pangkat: string;
  satuan_kerja: string;
  unit_utama: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

export interface User {
  id: string;
  email: string;
  nama?: string;
  role: 'admin' | 'user';
  created_at?: string;
  satuan_kerja?: string;
  unit_utama?: string;
}

export interface Notification {
  id: string;
  pegawai_id: string;
  type: 'kenaikan_pangkat' | 'reminder';
  message: string;
  sent_at?: string;
  created_at?: string;
  pegawai?: Pegawai;
}

export interface FilterOptions {
  satuan_kerja?: string;
  unit_utama?: string;
  golongan?: string;
  status?: string;
  status_kenaikan?: string;
  search?: string;
  bulan?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
