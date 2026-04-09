import React, { useEffect, useState, useCallback } from 'react'
import { getUpcomingKenaikanPangkat, getPegawai } from '../lib/supabase'
import type { Pegawai } from '../types/index.js'
import { 
  Calendar, Users, TrendingUp, Clock, BarChart3
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell
} from 'recharts'

const PublicDashboard: React.FC = () => {
  const [upcomingPegawai, setUpcomingPegawai] = useState<Pegawai[]>([])
  const [allPegawai, setAllPegawai] = useState<Pegawai[]>([])

  const fetchData = useCallback(async () => {
    try {
      const { data: upcoming } = await getUpcomingKenaikanPangkat({})
      setUpcomingPegawai(upcoming || [])

      const { data: all } = await getPegawai({})
      setAllPegawai(all || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }, [])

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

  const thisMonthCount = upcomingPegawai.filter(p => {
    const date = new Date(p.tmt_kenaikan_pangkat)
    const today = new Date()
    return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
  }).length

  const urgentCount = upcomingPegawai.filter(p => calculateDaysRemaining(p.tmt_kenaikan_pangkat) <= 30).length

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

  const getMasaTungguData = () => {
    const calculateYearsInGolongan = (tmtDate: string) => {
      if (!tmtDate) return 0
      const tmt = new Date(tmtDate)
      const now = new Date()
      const years = (now.getTime() - tmt.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
      return Math.round(years * 10) / 10
    }
    
    const data = allPegawai
      .filter(p => (p as any).tmt_golang_lama && p.status === 'aktif')
      .map(p => ({
        nama: p.nama.length > 20 ? p.nama.substring(0, 18) + '...' : p.nama,
        namaFull: p.nama,
        gol_lama: (p as any).golang_lama,
        years: calculateYearsInGolongan((p as any).tmt_golang_lama)
      }))
      .sort((a, b) => b.years - a.years)
      .slice(0, 10)
      .sort((a, b) => b.years - a.years)
      .slice(0, 10)
    
    const avgYears = data.length > 0 
      ? Math.round((data.reduce((sum, p) => sum + p.years, 0) / data.length) * 10) / 10 
      : 0
    const maxYears = data.length > 0 ? Math.max(...data.map(p => p.years)) : 0
    
    return { data, avgYears, maxYears }
  }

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
    
    allPegawai.filter(p => (p as any).tmt_golang_lama && p.status === 'aktif').forEach((p) => {
      const years = calculateYearsInGolongan((p as any).tmt_golang_lama)
      const bucket = buckets.find(b => years >= b.min && years < b.max)
      if (bucket) bucket.count++
    })
    
    return buckets
  }

  const monthlyData = getMonthlyPromotionData()
  const { data: masaTungguData, avgYears, maxYears } = getMasaTungguData()
  const masaGolonganDist = getMasaGolonganDistribution()

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', padding: '24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 4px 0', letterSpacing: '-0.03em' }}>
            Dashboard Kenaikan Pangkat
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)', margin: 0 }}>
            Informasi publik mengenai proyeksi kenaikan pangkat Pegawai
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase' }}>Total Pegawai</p>
                <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-text-primary)', margin: 0 }}>{allPegawai.length}</p>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-info-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users style={{ width: 24, height: 24, color: 'var(--color-info)' }} />
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase' }}>Akan Naik Pangkat</p>
                <p style={{ fontSize: 32, fontWeight: 800, color: '#8b5cf6', margin: 0 }}>{upcomingPegawai.length}</p>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp style={{ width: 24, height: 24, color: '#8b5cf6' }} />
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase' }}>Bulan Ini</p>
                <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-success)', margin: 0 }}>{thisMonthCount}</p>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar style={{ width: 24, height: 24, color: 'var(--color-success)' }} />
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase' }}>Mendesak</p>
                <p style={{ fontSize: 32, fontWeight: 800, color: '#f97316', margin: 0 }}>{urgentCount}</p>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: '#ffedd5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Clock style={{ width: 24, height: 24, color: '#f97316' }} />
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <BarChart3 style={{ width: 20, height: 20, color: '#8b5cf6' }} />
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
                Timeline Kenaikan Pangkat Mendatang
              </h3>
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
              Proyeksi kenaikan pangkat 12 bulan ke depan
            </p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} axisLine={{ stroke: 'var(--color-border)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} axisLine={{ stroke: 'var(--color-border)' }} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontSize: 13 }} formatter={(value) => [`${value || 0} orang`, 'Jumlah']} />
                <Bar dataKey="count" name="Jumlah" radius={[4, 4, 0, 0]}>
                  {monthlyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#8b5cf6' : 'var(--color-border)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 20 }}>
            <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Clock style={{ width: 20, height: 20, color: '#f59e0b' }} />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Masa Tunggu Kenaikan Pangkat</h3>
              </div>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
                Rata-rata: <strong>{avgYears} tahun</strong> (maks: {maxYears} tahun)
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={masaTungguData} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal vertical={false} />
                  <XAxis type="number" domain={[0, Math.max(maxYears + 1, 9)]} tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} tickFormatter={(v) => `${v} th`} />
                  <YAxis type="category" dataKey="nama" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} width={95} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontSize: 13 }} formatter={(value, _name, props) => [`${value} tahun`, `Gol: ${props?.payload?.gol_lama}`]} />
                  <Bar dataKey="years" name="Masa Tunggu" radius={[0, 4, 4, 0]} fill="#f59e0b">
                    {masaTungguData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.years >= 7 ? '#f97316' : entry.years >= 5 ? '#f59e0b' : '#10b981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Users style={{ width: 20, height: 20, color: '#3b82f6' }} />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Distribusi Masa Golongan</h3>
              </div>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '0 0 16px 0' }}>
                Distribusi masa kerja pergolongan
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={masaGolonganDist} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} tickFormatter={(v) => `${v} th`} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontSize: 13 }} formatter={(value) => [`${value || 0} orang`, 'Jumlah']} />
                  <Bar dataKey="count" name="Jumlah" radius={[4, 4, 0, 0]} fill="#3b82f6">
                    {masaGolonganDist.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.range === '7-8' ? '#f97316' : entry.count > 0 ? '#8b5cf6' : 'var(--color-border)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 32, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 12 }}>
          <p>Dibuat dengan SIMPEG - Sistem Informasi Manajemen Pegawai</p>
        </div>
      </div>
    </div>
  )
}

export default PublicDashboard