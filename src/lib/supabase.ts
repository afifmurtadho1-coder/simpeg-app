import { createClient } from '@supabase/supabase-js'
import type { Pegawai, User } from '../types/index.js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

// Auth functions
export const signUp = async (email: string, password: string, nama: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nama }
    }
  })
  return { data, error }
}

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// Get profile by user ID only (no auth call - avoids deadlock after signIn)
export const getUserProfile = async (userId: string): Promise<User> => {
  try {
    console.log('[getUserProfile] Querying profiles for:', userId)
    
    // Race the query against a timeout to prevent hanging
    const profilePromise = supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    const timeoutPromise = new Promise<{ data: null; error: { message: string } }>((resolve) => {
      setTimeout(() => {
        console.warn('[getUserProfile] Query timed out after 5s')
        resolve({ data: null, error: { message: 'Query timed out' } })
      }, 5000)
    })
    
    const { data, error } = await Promise.race([profilePromise, timeoutPromise])
    
    if (error || !data) {
      console.warn('[getUserProfile] Profile not found or error:', error?.message || 'no data')
      throw new Error(error?.message || 'Profile not found')
    }
    
    console.log('[getUserProfile] Success. User:', data.email, 'Role:', data.role)
    return data as User
  } catch (err) {
    console.warn('[getUserProfile] Exception:', err)
    throw err
  }
}

// Get current user using getSession (reads from local, doesn't lock like getUser)
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    console.log('[getCurrentUser] Starting via getSession...')
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    console.log('[getCurrentUser] getSession result:', session?.user?.email || 'no session', sessionError?.message || 'no error')
    
    if (sessionError || !session?.user) {
      console.log('[getCurrentUser] No active session')
      return null
    }
    
    const user = session.user
    return await getUserProfile(user.id)
  } catch (err) {
    console.error('[getCurrentUser] Exception:', err)
    return null
  }
}

// Pegawai functions
export const getPegawai = async (filters?: any) => {
  let query = supabase.from('pegawai').select('*')
  
  if (filters?.satuan_kerja) {
    query = query.eq('satuan_kerja', filters.satuan_kerja)
  }
  if (filters?.unit_utama) {
    query = query.eq('unit_utama', filters.unit_utama)
  }
  if (filters?.golongan) {
    query = query.or(`golongan_lama.eq.${filters.golongan},golongan_baru.eq.${filters.golongan}`)
  }
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.status_kenaikan) {
    query = query.eq('status_kenaikan_pangkat', filters.status_kenaikan)
  }
  if (filters?.search) {
    query = query.or(`nama.ilike.%${filters.search}%,nip.ilike.%${filters.search}%`)
  }
  
  const { data, error } = await query.order('no', { ascending: true })
  return { data: data as Pegawai[], error }
}

export const getPegawaiById = async (id: string) => {
  const { data, error } = await supabase
    .from('pegawai')
    .select('*')
    .eq('id', id)
    .single()
  return { data: data as Pegawai, error }
}

export const createPegawai = async (pegawai: Omit<Pegawai, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase
    .from('pegawai')
    .insert([pegawai])
    .select()
  return { data: data?.[0] as Pegawai, error }
}

export const updatePegawai = async (id: string, pegawai: Partial<Pegawai>) => {
  const { data, error } = await supabase
    .from('pegawai')
    .update(pegawai)
    .eq('id', id)
    .select()
  return { data: data?.[0] as Pegawai, error }
}

export const deletePegawai = async (id: string) => {
  const { error } = await supabase
    .from('pegawai')
    .delete()
    .eq('id', id)
  return { error }
}

// Get pegawai with upcoming kenaikan pangkat (within 3 months)
export const getUpcomingKenaikanPangkat = async (filters?: any) => {
  const today = new Date()
  const threeMonthsLater = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate())
  
  let query = supabase
    .from('pegawai')
    .select('*')
    .gte('tmt_kenaikan_pangkat', today.toISOString().split('T')[0])
    .lte('tmt_kenaikan_pangkat', threeMonthsLater.toISOString().split('T')[0])
    .eq('status', 'aktif')

  if (filters?.satuan_kerja) {
    query = query.eq('satuan_kerja', filters.satuan_kerja)
  }
  if (filters?.unit_utama) {
    query = query.eq('unit_utama', filters.unit_utama)
  }
  if (filters?.golongan) {
    query = query.or(`golongan_lama.eq.${filters.golongan},golongan_baru.eq.${filters.golongan}`)
  }
  if (filters?.search) {
    query = query.or(`nama.ilike.%${filters.search}%,nip.ilike.%${filters.search}%`)
  }
  if (filters?.bulan) {
    // Filter by specific month (format: YYYY-MM)
    const [year, month] = filters.bulan.split('-')
    const startDate = `${year}-${month}-01`
    const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0]
    query = query.gte('tmt_kenaikan_pangkat', startDate).lte('tmt_kenaikan_pangkat', endDate)
  }
  
  const { data, error } = await query.order('tmt_kenaikan_pangkat', { ascending: true })
  
  return { data: data as Pegawai[], error }
}

// User management (admin only)
export const getUsers = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
  return { data: data as User[], error }
}

export const updateUserRole = async (userId: string, role: 'admin' | 'user') => {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select()
  return { data: data?.[0] as User, error }
}

export const deleteUser = async (userId: string) => {
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId)
  return { error }
}

// Send email notification (using Supabase Edge Function or direct)
export const sendEmailNotification = async (to: string, subject: string, body: string) => {
  try {
    // Use Supabase Edge Function for sending emails
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: { to, subject, html: body }
    })
    return { data, error }
  } catch (err) {
    console.error('Email send error:', err)
    // Fallback: just log and save notification record
    return { data: null, error: err }
  }
}

// Save notification record
export const createNotification = async (pegawaiId: string, type: string, message: string) => {
  const { data, error } = await supabase
    .from('notifications')
    .insert([{ pegawai_id: pegawaiId, type, message }])
    .select()
  return { data, error }
}
