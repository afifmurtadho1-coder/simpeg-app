import React, { useEffect, useState, useCallback } from 'react'
import { getUpcomingKenaikanPangkat, getPegawai, sendEmailNotification, createNotification } from '../lib/supabase'
import type { Pegawai, FilterOptions } from '../types/index.js'
import { useToast } from '../contexts/ToastContext'
import { 
  Bell, Calendar, Users, Filter, Download, Search, Mail, 
  TrendingUp, Clock, AlertTriangle, ChevronDown, ChevronUp, 
  X, RefreshCw, Send, BarChart3
} from 'lucide-react'
import * as XLSX from 'xlsx'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell
} from 'recharts'

const Dashboard: React.FC = () => {
  const [upcomingPegawai, setUpcomingPegawai] = useState<Pegawai[]>([])
  const [allPegawai, setAllPegawai] = useState<Pegawai[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<FilterOptions>({})
  const [showFilters, setShowFilters] = useState(false)
  const [sendingEmail, setSendingEmail] = useState<string | null>(null)
  const [sendingAllEmails, setSendingAllEmails] = useState(false)
  const { showToast } = useToast()

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const { data: upcoming } = await getUpcomingKenaikanPangkat(filters)
      setUpcomingPegawai(upcoming || [])

      const { data: all } = await getPegawai(filters)
      setAllPegawai(all || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      showToast('error', 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }, [filters, showToast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const calculateDaysRemaining = (tmtDate: string) => {
    const today = new Date()
    const targetDate = new Date(tmtDate)
    const diffTime = targetDate.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const getUrgencyClass = (days: number) => {
    if (days <= 30) return 'urgent'
    if (days <= 60) return 'warning'
    return 'normal'
  }

  const handleExportExcel = () => {
    const dataToExport = upcomingPegawai.map((p, idx) => ({
      'No': idx + 1,
      'Nama': p.nama,
      'NIP': p.nip,
      'Jabatan': p.jabatan,
      'Golongan Lama': p.golongan_lama,
      'Pangkat Lama': p.pangkat_lama,
      'TMT Golongan Lama': p.tmt_golongan_lama,
      'Golongan Baru': p.golongan_baru,
      'Pangkat Baru': p.pangkat_baru,
      'TMT Golongan Baru': p.tmt_golongan_baru,
      'Status Kenaikan Pangkat': p.status_kenaikan_pangkat,
      'Rekomendasi Naik': p.rekomendasi_naik ? 'Ya' : 'Tidak',
      'TMT Kenaikan Pangkat': p.tmt_kenaikan_pangkat,
      'Satuan Kerja': p.satuan_kerja,
      'Unit Utama': p.unit_utama,
      'Status': p.status,
      'Sisa Hari': calculateDaysRemaining(p.tmt_kenaikan_pangkat),
    }))

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    
    // Auto-size columns
    const colWidths = Object.keys(dataToExport[0] || {}).map(key => ({
      wch: Math.max(key.length, ...dataToExport.map(row => String((row as any)[key] || '').length)) + 2
    }))
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Notifikasi Kenaikan Pangkat')
    XLSX.writeFile(wb, `notifikasi-kenaikan-pangkat-${new Date().toISOString().split('T')[0]}.xlsx`)
    showToast('success', 'Data berhasil di-export ke Excel')
  }

  const handleSendEmail = async (pegawai: Pegawai) => {
    setSendingEmail(pegawai.id)
    const days = calculateDaysRemaining(pegawai.tmt_kenaikan_pangkat)
    const subject = `[SIMPEG] Notifikasi Kenaikan Pangkat - ${pegawai.nama}`
    const body = `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 24px; border-radius: 12px; color: white; margin-bottom: 20px;">
          <h2 style="margin: 0 0 8px 0;">📢 Notifikasi Kenaikan Pangkat</h2>
          <p style="margin: 0; opacity: 0.9;">Sistem Informasi Manajemen Pegawai</p>
        </div>
        <div style="background: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <p>Yth. <strong>${pegawai.nama}</strong>,</p>
          <p>Kami informasikan bahwa kenaikan pangkat Anda akan dilaksanakan dalam <strong>${days} hari</strong>.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr><td style="padding: 8px; color: #64748b;">NIP</td><td style="padding: 8px; font-weight: 600;">${pegawai.nip}</td></tr>
            <tr style="background: #f1f5f9;"><td style="padding: 8px; color: #64748b;">Golongan Lama</td><td style="padding: 8px; font-weight: 600;">${pegawai.golongan_lama} / ${pegawai.pangkat_lama}</td></tr>
            <tr><td style="padding: 8px; color: #64748b;">Golongan Baru</td><td style="padding: 8px; font-weight: 600;">${pegawai.golongan_baru} / ${pegawai.pangkat_baru}</td></tr>
            <tr style="background: #f1f5f9;"><td style="padding: 8px; color: #64748b;">TMT Kenaikan</td><td style="padding: 8px; font-weight: 600;">${new Date(pegawai.tmt_kenaikan_pangkat).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
            <tr><td style="padding: 8px; color: #64748b;">Satuan Kerja</td><td style="padding: 8px; font-weight: 600;">${pegawai.satuan_kerja}</td></tr>
          </table>
          <p>Mohon segera melengkapi persyaratan administrasi yang diperlukan.</p>
          <p style="color: #64748b; font-size: 12px; margin-top: 24px;">Email ini dikirim otomatis oleh SIMPEG. Harap tidak membalas email ini.</p>
        </div>
      </div>
    `

    try {
      await sendEmailNotification('', subject, body)
      await createNotification(pegawai.id, 'kenaikan_pangkat', `Notifikasi kenaikan pangkat untuk ${pegawai.nama} - ${days} hari lagi`)
      showToast('success', `Notifikasi berhasil dikirim untuk ${pegawai.nama}`)
    } catch (error) {
      // Save notification record even if email fails
      await createNotification(pegawai.id, 'kenaikan_pangkat', `Notifikasi kenaikan pangkat untuk ${pegawai.nama} - ${days} hari lagi`)
      showToast('info', `Notifikasi tercatat untuk ${pegawai.nama} (email perlu konfigurasi)`)
    } finally {
      setSendingEmail(null)
    }
  }

  const handleSendAllEmails = async () => {
    if (!confirm(`Kirim notifikasi untuk ${upcomingPegawai.length} pegawai?`)) return
    setSendingAllEmails(true)
    
    for (const pegawai of upcomingPegawai) {
      await handleSendEmail(pegawai)
    }
    
    setSendingAllEmails(false)
    showToast('success', `Semua notifikasi berhasil dikirim`)
  }

  const clearFilters = () => {
    setFilters({})
  }

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined && v !== '')

  const uniqueSatuanKerja = [...new Set(allPegawai.map(p => p.satuan_kerja).filter(Boolean))]
  const uniqueUnitUtama = [...new Set(allPegawai.map(p => p.unit_utama).filter(Boolean))]
  const uniqueGolongan = [...new Set(allPegawai.map(p => p.golongan_baru).filter(Boolean))].sort()

  // Stats
  const thisMonthCount = upcomingPegawai.filter(p => {
    const date = new Date(p.tmt_kenaikan_pangkat)
    const today = new Date()
    return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
  }).length

  const urgentCount = upcomingPegawai.filter(p => calculateDaysRemaining(p.tmt_kenaikan_pangkat) <= 30).length

  // === CHART DATA PROCESSING ===
  
  // Chart 1: Timeline Kenaikan Pangkat (12 bulan ke depan)
  const getMonthlyPromotionData = () => {
    const months: { [key: string]: number } = {}
    const today = new Date()
    
    for (let i = 0; i < 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      months[key] = 0
    }
    
    upcomingPegawai.forEach(p => {
      const date = new Date(p.tmt_kenaikan_pangkat)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (months[key] !== undefined) {
        months[key]++
      }
    })
    
    return Object.entries(months).map(([month, count]) => ({
      month,
      label: new Date(month + '-01').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }),
      count
    }))
  }

  // Chart 2: Masa Tunggu Kenaikan Pangkat (horizontal bar - diurutkan dari paling lama)
  const getMasaTungguData = () => {
    const calculateYearsInGolongan = (tmtDate: string) => {
      if (!tmtDate) return 0
      const tmt = new Date(tmtDate)
      const now = new Date()
      const years = (now.getTime() - tmt.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
      return Math.round(years * 10) / 10
    }
    
    const data = allPegawai
      .filter(p => p.tmt_golongan_lama && p.status === 'aktif')
      .map(p => ({
        nama: p.nama.length > 20 ? p.nama.substring(0, 18) + '...' : p.nama,
        namaFull: p.nama,
        nip: p.nip,
        gol_lama: p.golongan_lama,
        years: calculateYearsInGolongan(p.tmt_golongan_lama)
      }))
      .sort((a, b) => b.years - a.years)
      .slice(0, 10)
    
    const avgYears = data.length > 0 
      ? Math.round((data.reduce((sum, p) => sum + p.years, 0) / data.length) * 10) / 10 
      : 0
    const maxYears = data.length > 0 ? Math.max(...data.map(p => p.years)) : 0
    
    return { data, avgYears, maxYears }
  }

  // Chart 3: Distribusi Masa Golongan (histogram bucket 1 tahun, 3-9 tahun)
  const getMasaGolonganDistribution = () => {
    const calculateYearsInGolongan = (tmtDate: string) => {
      if (!tmtDate) return 0
      const tmt = new Date(tmtDate)
      const now = new Date()
      const years = (now.getTime() - tmt.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
      return Math.floor(years)
    }
    
    const buckets = [
      { range: '3-4', min: 3, max: 4, count: 0 },
      { range: '4-5', min: 4, max: 5, count: 0 },
      { range: '5-6', min: 5, max: 6, count: 0 },
      { range: '6-7', min: 6, max: 7, count: 0 },
      { range: '7-8', min: 7, max: 8, count: 0 },
      { range: '8-9', min: 8, max: 9, count: 0 },
    ]
    
    allPegawai.filter(p => p.tmt_golongan_lama && p.status === 'aktif').forEach(p => {
      const years = calculateYearsInGolongan(p.tmt_golongan_lama)
      const bucket = buckets.find(b => years >= b.min && years < b.max)
      if (bucket) bucket.count++
    })
    
    return buckets
  }

  const monthlyData = getMonthlyPromotionData()
  const { data: masaTungguData, avgYears, maxYears } = getMasaTungguData()
  const masaGolonganDist = getMasaGolonganDistribution()
  const today = new Date()
  const monthOptions = []
  for (let i = 0; i < 3; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1)
    monthOptions.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div className="animate-fade-in" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 4px 0', letterSpacing: '-0.03em' }}>
            Dashboard
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)', margin: 0 }}>
            Notifikasi kenaikan pangkat dalam 3 bulan ke depan
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => fetchData()} className="btn btn-ghost" title="Refresh">
            <RefreshCw style={{ width: 16, height: 16 }} />
          </button>
          <button onClick={() => setShowFilters(!showFilters)} className={`btn btn-ghost ${hasActiveFilters ? 'animate-pulse-glow' : ''}`}>
            <Filter style={{ width: 16, height: 16 }} />
            Filter
            {hasActiveFilters && (
              <span className="badge badge-purple" style={{ padding: '1px 6px', fontSize: 10, marginLeft: 4 }}>
                Aktif
              </span>
            )}
            {showFilters ? <ChevronUp style={{ width: 14, height: 14 }} /> : <ChevronDown style={{ width: 14, height: 14 }} />}
          </button>
          {upcomingPegawai.length > 0 && (
            <button onClick={handleSendAllEmails} disabled={sendingAllEmails} className="btn btn-warning">
              <Send style={{ width: 16, height: 16 }} />
              {sendingAllEmails ? 'Mengirim...' : 'Kirim Semua Email'}
            </button>
          )}
          <button onClick={handleExportExcel} className="btn btn-success" disabled={upcomingPegawai.length === 0}>
            <Download style={{ width: 16, height: 16 }} />
            Export Excel
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="stat-card accent-info animate-fade-in-up stagger-1">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Pegawai</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, lineHeight: 1 }}>{allPegawai.length}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-info-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users style={{ width: 24, height: 24, color: 'var(--color-info)' }} />
            </div>
          </div>
        </div>

        <div className="stat-card accent-warning animate-fade-in-up stagger-2">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Akan Naik Pangkat</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-warning)', margin: 0, lineHeight: 1 }}>{upcomingPegawai.length}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-warning-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp style={{ width: 24, height: 24, color: 'var(--color-warning)' }} />
            </div>
          </div>
        </div>

        <div className="stat-card accent-success animate-fade-in-up stagger-3">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bulan Ini</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-success)', margin: 0, lineHeight: 1 }}>{thisMonthCount}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar style={{ width: 24, height: 24, color: 'var(--color-success)' }} />
            </div>
          </div>
        </div>

        <div className="stat-card accent-danger animate-fade-in-up stagger-4">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mendesak (&lt;30 hari)</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-danger)', margin: 0, lineHeight: 1 }}>{urgentCount}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-danger-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className={urgentCount > 0 ? 'animate-notification' : ''}>
              <AlertTriangle style={{ width: 24, height: 24, color: 'var(--color-danger)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Chart 1: Timeline Kenaikan Pangkat */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <BarChart3 style={{ width: 20, height: 20, color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              Timeline Kenaikan Pangkat Mendatang
            </h3>
            <span className="badge badge-purple">12 Bulan</span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
            Volume kenaikan pangkat per bulan — membantu bagian kepegawaian menyiapkan SK dan proses administrasi tepat waktu
          </p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis 
                dataKey="label" 
                tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                axisLine={{ stroke: 'var(--color-border)' }}
              />
              <YAxis 
                tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                axisLine={{ stroke: 'var(--color-border)' }}
                allowDecimals={false}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'var(--color-bg)', 
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 13
                }}
                formatter={(value) => [`${value || 0} orang`, 'Jumlah']}
                labelFormatter={(label) => `Bulan: ${label}`}
              />
              <Bar dataKey="count" name="Jumlah" radius={[4, 4, 0, 0]}>
                {monthlyData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.count > 0 ? '#8b5cf6' : 'var(--color-border)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
            {monthlyData.some(m => m.count > 0) && (
            <div style={{ marginTop: 12, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {monthlyData.filter(m => m.count > 0).map(m => (
                <span key={m.month} className="badge badge-purple" style={{ fontSize: 11 }}>
                  {m.label}: {m.count} orang
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Charts 2 & 3: Side by Side */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 20 }}>
          {/* Chart 2: Masa Tunggu KP */}
          <div className="glass-card animate-fade-in-up" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Clock style={{ width: 20, height: 20, color: 'var(--color-warning)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
                Masa Tunggu Kenaikan Pangkat
              </h3>
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
              Rata-rata: <strong>{avgYears} tahun</strong> (maks: {maxYears} tahun) — identifikasi pegawai yang "antri" paling lama
            </p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart 
                data={masaTungguData} 
                layout="vertical"
                margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={true} vertical={false} />
                <XAxis 
                  type="number"
                  domain={[0, Math.max(maxYears + 1, 9)]}
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tickFormatter={(v) => `${v} th`}
                />
                <YAxis 
                  type="category"
                  dataKey="nama"
                  tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  width={95}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--color-bg)', 
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 13
                  }}
                  formatter={(value, _name, props) => [
                    `${value} tahun`, 
                    `Gol: ${props?.payload?.gol_lama}`
                  ]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.namaFull || ''}
                />
                <Bar 
                  dataKey="years" 
                  name="Masa Tunggu" 
                  radius={[0, 4, 4, 0]}
                  fill="#f59e0b"
                >
                  {masaTungguData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.years >= 7 ? '#f97316' : entry.years >= 5 ? '#f59e0b' : '#10b981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 3: Distribusi Masa Golongan */}
          <div className="glass-card animate-fade-in-up" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Users style={{ width: 20, height: 20, color: 'var(--color-info)' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
                Distribusi Masa Golongan
              </h3>
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
              Mayoritas di bucket 7-8 tahun — sinyal bottleneck sistemik yang perlu dievaluasi
            </p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={masaGolonganDist} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis 
                  dataKey="range"
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tickFormatter={(v) => `${v} th`}
                />
                <YAxis 
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  allowDecimals={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--color-bg)', 
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 13
                  }}
                  formatter={(value) => [`${value || 0} orang`, 'Jumlah']}
                  labelFormatter={(_, payload) => `Masa Golongan: ${payload?.[0]?.payload?.range} tahun`}
                />
                <Bar dataKey="count" name="Jumlah" radius={[4, 4, 0, 0]} fill="#3b82f6">
                  {masaGolonganDist.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.range === '7-8' ? '#f97316' : entry.count > 0 ? '#8b5cf6' : 'var(--color-border)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="glass-card animate-fade-in" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0 }}>
              <Filter style={{ width: 16, height: 16, display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
              Filter Dashboard
            </h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="btn btn-ghost" style={{ padding: '4px 12px', fontSize: 12 }}>
                <X style={{ width: 14, height: 14 }} />
                Reset Filter
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label className="form-label">Cari Nama / NIP</label>
              <div style={{ position: 'relative' }}>
                <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  placeholder="Ketik nama atau NIP..."
                  value={filters.search || ''}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                />
              </div>
            </div>

            <div>
              <label className="form-label">Satuan Kerja</label>
              <select
                value={filters.satuan_kerja || ''}
                onChange={(e) => setFilters({ ...filters, satuan_kerja: e.target.value || undefined })}
                className="form-select"
              >
                <option value="">Semua Satuan Kerja</option>
                {uniqueSatuanKerja.map(sk => (
                  <option key={sk} value={sk}>{sk}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Unit Utama</label>
              <select
                value={filters.unit_utama || ''}
                onChange={(e) => setFilters({ ...filters, unit_utama: e.target.value || undefined })}
                className="form-select"
              >
                <option value="">Semua Unit Utama</option>
                {uniqueUnitUtama.map(uu => (
                  <option key={uu} value={uu}>{uu}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Golongan</label>
              <select
                value={filters.golongan || ''}
                onChange={(e) => setFilters({ ...filters, golongan: e.target.value || undefined })}
                className="form-select"
              >
                <option value="">Semua Golongan</option>
                {uniqueGolongan.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Bulan Kenaikan</label>
              <select
                value={filters.bulan || ''}
                onChange={(e) => setFilters({ ...filters, bulan: e.target.value || undefined })}
                className="form-select"
              >
                <option value="">Semua Bulan (3 bln)</option>
                {monthOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Table */}
      <div className="glass-card animate-fade-in-up" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: upcomingPegawai.length > 0 ? 'var(--color-warning)' : 'var(--color-success)' }} className={upcomingPegawai.length > 0 ? 'animate-notification' : ''} />
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              Notifikasi Kenaikan Pangkat
            </h2>
            <span className="badge badge-neutral">{upcomingPegawai.length} pegawai</span>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 60, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <p style={{ color: 'var(--color-text-muted)', fontSize: 14, margin: 0 }}>Memuat data...</p>
          </div>
        ) : upcomingPegawai.length === 0 ? (
          <div className="empty-state">
            <Bell style={{ width: 56, height: 56, margin: '0 auto 16px', color: 'var(--color-text-muted)', opacity: 0.3 }} />
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-text-secondary)', margin: '0 0 8px 0' }}>Tidak ada notifikasi</h3>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: 0 }}>
              Tidak ada pegawai yang akan naik pangkat dalam 3 bulan ke depan
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>NIP</th>
                  <th>Jabatan</th>
                  <th>Gol/Pangkat Lama</th>
                  <th>Gol/Pangkat Baru</th>
                  <th>TMT Kenaikan</th>
                  <th>Sisa Waktu</th>
                  <th>Rekomendasi</th>
                  <th>Satuan Kerja</th>
                  <th>Unit Utama</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {upcomingPegawai.map((pegawai, idx) => {
                  const daysRemaining = calculateDaysRemaining(pegawai.tmt_kenaikan_pangkat)
                  const urgency = getUrgencyClass(daysRemaining)
                  return (
                    <tr key={pegawai.id} className="animate-fade-in" style={{ animationDelay: `${idx * 0.03}s` }}>
                      <td>{idx + 1}</td>
                      <td className="name-cell">{pegawai.nama}</td>
                      <td>{pegawai.nip}</td>
                      <td>{pegawai.jabatan}</td>
                      <td>{pegawai.golongan_lama} / {pegawai.pangkat_lama}</td>
                      <td>
                        <span className="badge badge-info">{pegawai.golongan_baru} / {pegawai.pangkat_baru}</span>
                      </td>
                      <td>{new Date(pegawai.tmt_kenaikan_pangkat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td>
                        <span className={`badge ${
                          urgency === 'urgent' ? 'badge-danger' :
                          urgency === 'warning' ? 'badge-warning' :
                          'badge-success'
                        }`}>
                          <Clock style={{ width: 12, height: 12 }} />
                          {daysRemaining} hari
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${pegawai.rekomendasi_naik ? 'badge-success' : 'badge-neutral'}`}>
                          {pegawai.rekomendasi_naik ? 'Ya' : 'Belum'}
                        </span>
                      </td>
                      <td>{pegawai.satuan_kerja}</td>
                      <td>{pegawai.unit_utama}</td>
                      <td>
                        <button
                          onClick={() => handleSendEmail(pegawai)}
                          disabled={sendingEmail === pegawai.id}
                          className="btn btn-ghost"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          title="Kirim notifikasi email"
                        >
                          {sendingEmail === pegawai.id ? (
                            <div className="spinner spinner-sm" />
                          ) : (
                            <>
                              <Mail style={{ width: 14, height: 14 }} />
                              Kirim
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
