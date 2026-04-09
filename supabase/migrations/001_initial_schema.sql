-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create pegawai table
CREATE TABLE IF NOT EXISTS pegawai (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  no INTEGER NOT NULL,
  nama TEXT NOT NULL,
  nip TEXT UNIQUE NOT NULL,
  jabatan TEXT NOT NULL,
  golongan_lama TEXT NOT NULL,
  pangkat_lama TEXT NOT NULL,
  tmt_golongan_lama DATE NOT NULL,
  golongan_baru TEXT NOT NULL,
  pangkat_baru TEXT NOT NULL,
  tmt_golongan_baru DATE NOT NULL,
  status_kenaikan_pangkat TEXT CHECK (status_kenaikan_pangkat IN ('akan_naik', 'sudah_naik', 'belum_waktunya', 'ditangguhkan')),
  rekomendasi_naik BOOLEAN DEFAULT false,
  status TEXT CHECK (status IN ('aktif', 'nonaktif', 'pensiun')) DEFAULT 'aktif',
  tmt_kenaikan_pangkat DATE NOT NULL,
  satuan_kerja TEXT NOT NULL,
  unit_utama TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  nama TEXT,
  role TEXT CHECK (role IN ('admin', 'user')) DEFAULT 'user',
  satuan_kerja TEXT,
  unit_utama TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  pegawai_id UUID REFERENCES pegawai(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('kenaikan_pangkat', 'reminder')),
  message TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pegawai_nip ON pegawai(nip);
CREATE INDEX IF NOT EXISTS idx_pegawai_nama ON pegawai(nama);
CREATE INDEX IF NOT EXISTS idx_pegawai_satuan_kerja ON pegawai(satuan_kerja);
CREATE INDEX IF NOT EXISTS idx_pegawai_unit_utama ON pegawai(unit_utama);
CREATE INDEX IF NOT EXISTS idx_pegawai_status ON pegawai(status);
CREATE INDEX IF NOT EXISTS idx_pegawai_tmt_kenaikan ON pegawai(tmt_kenaikan_pangkat);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_notifications_pegawai ON notifications(pegawai_id);

-- Enable Row Level Security (RLS)
ALTER TABLE pegawai ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pegawai table
-- Everyone can read pegawai
CREATE POLICY "Allow read access to all users" ON pegawai
  FOR SELECT USING (true);

-- Only admin can insert/update/delete
CREATE POLICY "Allow insert for admin" ON pegawai
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Allow update for admin" ON pegawai
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Allow delete for admin" ON pegawai
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for profiles table
CREATE POLICY "Allow users to read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Allow admin to read all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Allow admin to update profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for notifications table
CREATE POLICY "Allow read access to all users" ON notifications
  FOR SELECT USING (true);

CREATE POLICY "Allow insert for admin" ON notifications
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Function to auto-create profile after signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nama, role)
  VALUES (
    NEW.id, 
    NEW.email,
    NEW.raw_user_meta_data->>'nama',
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for pegawai updated_at
DROP TRIGGER IF EXISTS update_pegawai_updated_at ON pegawai;
CREATE TRIGGER update_pegawai_updated_at
  BEFORE UPDATE ON pegawai
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
