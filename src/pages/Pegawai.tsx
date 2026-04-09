import React, { useEffect, useState, useCallback } from 'react'
import { getPegawai, createPegawai, updatePegawai, deletePegawai } from '../lib/supabase'
import type { Pegawai as PegawaiType, FilterOptions } from '../types'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { Plus, Search, Filter, Edit2, Trash2, X, Download, Upload, ChevronDown, ChevronUp, Eye, RefreshCw, Users, FileDown } from 'lucide-react'
import * as XLSX from 'xlsx'

const PegawaiPage: React.FC = () => {
  const [pegawaiList, setPegawaiList] = useState<PegawaiType[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showDetail, setShowDetail] = useState<PegawaiType | null>(null)
  const [editingPegawai, setEditingPegawai] = useState<PegawaiType | null>(null)
  const [filters, setFilters] = useState<FilterOptions>({})
  const [showFilters, setShowFilters] = useState(false)
  const [importing, setImporting] = useState(false)
  const { isAdmin } = useAuth()
  const { showToast } = useToast()

  const [formData, setFormData] = useState<Partial<PegawaiType>>({
    no: 1,
    nama: '',
    nip: '',
    jabatan: '',
    golongan_lama: '',
    pangkat_lama: '',
    tmt_golongan_lama: '',
    golongan_baru: '',
    pangkat_baru: '',
    tmt_golongan_baru: '',
    status_kenaikan_pangkat: 'belum_waktunya',
    rekomendasi_naik: false,
    status: 'aktif',
    tmt_kenaikan_pangkat: '',
    satuan_kerja: '',
    unit_utama: '',
  })

  // Safe date formatter for display
  const displayDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '-'
    try {
      const date = new Date(dateString)
      // Check if date is valid
      if (isNaN(date.getTime())) return dateString
      return date.toLocaleDateString('id-ID')
    } catch (e) {
      return dateString || '-'
    }
  }

  const fetchPegawai = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await getPegawai(filters)
      if (error) throw error
      setPegawaiList(data || [])
    } catch (error: any) {
      console.error('Error fetching pegawai:', error)
      showToast('error', error.message || 'Gagal memuat data pegawai')
    } finally {
      setLoading(false)
    }
  }, [filters, showToast])

  useEffect(() => {
    fetchPegawai()
  }, [fetchPegawai])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingPegawai) {
        const { error } = await updatePegawai(editingPegawai.id, formData)
        if (error) throw error
        showToast('success', 'Data pegawai berhasil diupdate')
      } else {
        const { error } = await createPegawai(formData as Omit<PegawaiType, 'id' | 'created_at' | 'updated_at'>)
        if (error) throw error
        showToast('success', 'Pegawai baru berhasil ditambahkan')
      }
      setShowForm(false)
      setEditingPegawai(null)
      resetForm()
      fetchPegawai()
    } catch (error: any) {
      console.error('Error saving pegawai:', error)
      
      // Handle specific error codes with user-friendly messages
      let errorMessage = 'Gagal menyimpan data'
      
      if (error?.code === '23505') {
        // Duplicate key violation
        if (error?.message?.includes('pegawai_nip_key')) {
          errorMessage = `NIP "${formData.nip}" sudah terdaftar. Silakan gunakan NIP yang berbeda.`
        } else {
          errorMessage = 'Data sudah ada dalam database. Silakan periksa kembali input Anda.'
        }
      } else if (error?.code === '23502') {
        // Not null violation
        errorMessage = 'Data wajib diisi tidak lengkap. Silakan lengkapi semua field yang diperlukan.'
      } else if (error?.code === '23503') {
        // Foreign key violation
        errorMessage = 'Data referensi tidak ditemukan. Silakan periksa kembali input Anda.'
      } else if (error?.code === '23514') {
        // Check constraint violation
        if (error?.message?.includes('status_kenaikan_pangkat')) {
          errorMessage = 'Status Kenaikan Pangkat tidak valid. Pilih: Akan Naik, Sudah Naik, Belum Waktunya, atau Ditangguhkan.'
        } else {
          errorMessage = 'Data tidak memenuhi aturan validasi. Silakan periksa kembali input Anda.'
        }
      } else if (error?.message) {
        errorMessage = error.message
      }
      
      showToast('error', errorMessage)
    }
  }

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data ${nama}?`)) return
    try {
      const { error } = await deletePegawai(id)
      if (error) throw error
      showToast('success', `Data ${nama} berhasil dihapus`)
      fetchPegawai()
    } catch (error: any) {
      console.error('Error deleting pegawai:', error)
      showToast('error', error?.message || 'Gagal menghapus data')
    }
  }

  const handleEdit = (pegawai: PegawaiType) => {
    setEditingPegawai(pegawai)
    setFormData(pegawai)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      no: pegawaiList.length + 1,
      nama: '',
      nip: '',
      jabatan: '',
      golongan_lama: '',
      pangkat_lama: '',
      tmt_golongan_lama: '',
      golongan_baru: '',
      pangkat_baru: '',
      tmt_golongan_baru: '',
      status_kenaikan_pangkat: 'belum_waktunya',
      rekomendasi_naik: false,
      status: 'aktif',
      tmt_kenaikan_pangkat: '',
      satuan_kerja: '',
      unit_utama: '',
    })
  }

  const handleExportExcel = () => {
    const dataToExport = pegawaiList.map(p => ({
      'No': p.no,
      'Nama': p.nama,
      'NIP': p.nip,
      'Jabatan': p.jabatan,
      'Golongan Lama': p.golongan_lama,
      'Pangkat Lama': p.pangkat_lama,
      'TMT Golongan Lama': p.tmt_golongan_lama,
      'Golongan Baru': p.golongan_baru,
      'Pangkat Baru': p.pangkat_baru,
      'TMT Golongan Baru': p.tmt_golongan_baru,
      'Status Kenaikan': p.status_kenaikan_pangkat,
      'Rekomendasi Naik': p.rekomendasi_naik ? 'Ya' : 'Tidak',
      'Status': p.status,
      'TMT Kenaikan Pangkat': p.tmt_kenaikan_pangkat,
      'Satuan Kerja': p.satuan_kerja,
      'Unit Utama': p.unit_utama,
    }))

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    
    // Auto-size columns
    const colWidths = Object.keys(dataToExport[0] || {}).map(key => ({
      wch: Math.max(key.length, ...dataToExport.map(row => String((row as any)[key] || '').length)) + 2
    }))
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Data Pegawai')
    XLSX.writeFile(wb, `data-pegawai-${new Date().toISOString().split('T')[0]}.xlsx`)
    showToast('success', 'Data berhasil di-export ke Excel')
  }

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'No': 1,
        'Nama': 'Contoh Nama',
        'NIP': '199001012020011001',
        'Jabatan': 'Pranata Komputer Ahli Pertama',
        'Golongan Lama': 'III/a',
        'Pangkat Lama': 'Penata Muda',
        'TMT Golongan Lama': '2023-01-01',
        'Golongan Baru': 'III/b',
        'Pangkat Baru': 'Penata Muda Tk. I',
        'TMT Golongan Baru': '2025-01-01',
        'Status Kenaikan': 'akan_naik',
        'Rekomendasi Naik': 'Ya',
        'Status': 'aktif',
        'TMT Kenaikan Pangkat': '2025-04-01',
        'Satuan Kerja': 'Dinas Kominfo',
        'Unit Utama': 'Bidang Aplikasi',
      }
    ]

    const ws = XLSX.utils.json_to_sheet(templateData)
    // Adjust column widths
    const colWidths = Object.keys(templateData[0]).map(key => ({
      wch: Math.max(key.length, 20)
    }))
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Template')
    XLSX.writeFile(wb, 'template_import_pegawai.xlsx')
    showToast('success', 'Template berhasil didownload')
  }

  // Helper function to normalize status_kenaikan_pangkat values
  const normalizeStatusKenaikan = (value: any): string => {
    if (!value) return 'belum_waktunya'
    
    const normalized = String(value).toLowerCase().trim()
      .replace(/ /g, '_')
      .replace(/-/g, '_')
    
    // Map various input formats to valid enum values
    const validValues: Record<string, string> = {
      'akan_naik': 'akan_naik',
      'akan naik': 'akan_naik',
      'akan-naik': 'akan_naik',
      'belum_naik': 'akan_naik',
      'belum naik': 'akan_naik',
      'sudah_naik': 'sudah_naik',
      'sudah naik': 'sudah_naik',
      'sudah-naik': 'sudah_naik',
      'naik': 'sudah_naik',
      'belum_waktunya': 'belum_waktunya',
      'belum waktunya': 'belum_waktunya',
      'belum-waktunya': 'belum_waktunya',
      'belum': 'belum_waktunya',
      'ditangguhkan': 'ditangguhkan',
      'tangguh': 'ditangguhkan',
      'ditangguh': 'ditangguhkan',
    }
    
    return validValues[normalized] || 'belum_waktunya'
  }

  // Helper function to normalize status pegawai values
  const normalizeStatusPegawai = (value: any): string => {
    if (!value) return 'aktif'
    
    const normalized = String(value).toLowerCase().trim()
    
    const validValues: Record<string, string> = {
      'aktif': 'aktif',
      'active': 'aktif',
      'nonaktif': 'nonaktif',
      'non aktif': 'nonaktif',
      'non-aktif': 'nonaktif',
      'tidak aktif': 'nonaktif',
      'pensiun': 'pensiun',
      'pension': 'pensiun',
      'retired': 'pensiun',
    }
    
    return validValues[normalized] || 'aktif'
  }

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)

        let successCount = 0
        let errorCount = 0
        let duplicateNipErrors: string[] = []
        let checkConstraintErrors: string[] = []

        // Process data in smaller batches with delay to prevent session issues
        const batchSize = 10
        const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
        
        for (let batchStart = 0; batchStart < jsonData.length; batchStart += batchSize) {
          const batch = jsonData.slice(batchStart, batchStart + batchSize)
          
          for (let i = 0; i < batch.length; i++) {
            const row = batch[i] as any
            const rowNum = batchStart + i + 2 // +2 because Excel row 1 is header
            
            try {
              // Normalize status_kenaikan_pangkat value
              let statusKenaikan = normalizeStatusKenaikan(row['Status Kenaikan'] || row['Status Kenaikan Pangkat'] || 'belum_waktunya')
              
              // Normalize status value
              let statusPegawai = normalizeStatusPegawai(row['Status'] || 'aktif')
              
              const pegawaiData = {
                no: row['No'] || row['NO'] || 0,
                nama: row['Nama'] || row['NAMA'] || '',
                nip: String(row['NIP'] || ''),
                jabatan: row['Jabatan'] || row['JABATAN'] || '',
                golongan_lama: row['Golongan Lama'] || row['GOLONGAN LAMA'] || '',
                pangkat_lama: row['Pangkat Lama'] || row['PANGKAT LAMA'] || '',
                tmt_golongan_lama: formatDate(row['TMT Golongan Lama'] || row['TMT GOLONGAN LAMA']),
                golongan_baru: row['Golongan Baru'] || row['GOLONGAN BARU'] || '',
                pangkat_baru: row['Pangkat Baru'] || row['PANGKAT BARU'] || '',
                tmt_golongan_baru: formatDate(row['TMT Golongan Baru'] || row['TMT GOLONGAN BARU']),
                status_kenaikan_pangkat: statusKenaikan,
                rekomendasi_naik: row['Rekomendasi Naik'] === 'Ya' || row['Rekomendasi Naik'] === 'YA' || row['Rekomendasi Naik'] === true,
                status: statusPegawai,
                tmt_kenaikan_pangkat: formatDate(row['TMT Kenaikan Pangkat'] || row['TMT KENAIKAN PANGKAT']),
                satuan_kerja: row['Satuan Kerja'] || row['SATUAN KERJA'] || '',
                unit_utama: row['Unit Utama'] || row['UNIT UTAMA'] || '',
              }

              const { error } = await createPegawai(pegawaiData as any)
              if (error) {
                errorCount++
                console.error('Import row error:', error)
                
                // Track duplicate NIP errors specifically
                if (error?.code === '23505' && error?.message?.includes('pegawai_nip_key')) {
                  duplicateNipErrors.push(`Baris ${rowNum}: NIP "${pegawaiData.nip}" sudah terdaftar`)
                }
                // Track check constraint violations
                if (error?.code === '23514') {
                  if (error?.message?.includes('status_kenaikan_pangkat')) {
                    checkConstraintErrors.push(`Baris ${rowNum}: Status Kenaikan "${row['Status Kenaikan'] || row['Status Kenaikan Pangkat']}" tidak valid. Gunakan: Akan Naik, Sudah Naik, Belum Waktunya, atau Ditangguhkan`)
                  } else {
                    checkConstraintErrors.push(`Baris ${rowNum}: Data tidak memenuhi aturan validasi`)
                  }
                }
              } else {
                successCount++
              }
            } catch (rowError) {
              errorCount++
              console.error('Row processing error:', rowError)
            }
          }
          
          // Add delay between batches to prevent session/rate limit issues
          if (batchStart + batchSize < jsonData.length) {
            await delay(500)
          }
        }

        if (errorCount > 0) {
          if (duplicateNipErrors.length > 0 || checkConstraintErrors.length > 0) {
            // Show detailed errors
            const allErrors = [...duplicateNipErrors, ...checkConstraintErrors]
            const errorDetails = allErrors.slice(0, 3).join('\n')
            const moreErrors = allErrors.length > 3 ? `\n...dan ${allErrors.length - 3} error lainnya` : ''
            showToast('error', `Import selesai: ${successCount} berhasil, ${errorCount} gagal\n\n${errorDetails}${moreErrors}`)
          } else {
            showToast('info', `Import selesai: ${successCount} berhasil, ${errorCount} gagal`)
          }
        } else {
          showToast('success', `${successCount} data berhasil di-import!`)
        }
        fetchPegawai()
      } catch (error) {
        console.error('Error importing:', error)
        showToast('error', 'Gagal import data. Pastikan format Excel sesuai.')
      } finally {
        setImporting(false)
      }
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  const formatDate = (dateValue: any): string => {
    if (!dateValue) return ''
    if (typeof dateValue === 'number') {
      // Excel serial date number
      const utcDays = Math.floor(dateValue - 25569)
      const utcValue = utcDays * 86400
      const date = new Date(utcValue * 1000)
      return date.toISOString().split('T')[0]
    }
    if (typeof dateValue === 'string') {
      const parts = dateValue.split(/[-\/]/)
      if (parts.length === 3) {
        if (parts[0].length === 4) return dateValue // Already YYYY-MM-DD
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`
      }
      return dateValue
    }
    if (dateValue instanceof Date) {
      return dateValue.toISOString().split('T')[0]
    }
    return ''
  }

  const clearFilters = () => setFilters({})
  const hasActiveFilters = Object.values(filters).some(v => v !== undefined && v !== '')

  const uniqueSatuanKerja = [...new Set(pegawaiList.map(p => p.satuan_kerja).filter(Boolean))]
  const uniqueUnitUtama = [...new Set(pegawaiList.map(p => p.unit_utama).filter(Boolean))]
  const uniqueGolongan = [...new Set(pegawaiList.map(p => p.golongan_baru).filter(Boolean))].sort()

  const statusKenaikanLabel: Record<string, string> = {
    'akan_naik': 'Akan Naik',
    'sudah_naik': 'Sudah Naik',
    'belum_waktunya': 'Belum Waktunya',
    'ditangguhkan': 'Ditangguhkan',
  }

  const statusKenaikanBadge: Record<string, string> = {
    'akan_naik': 'badge-warning',
    'sudah_naik': 'badge-success',
    'belum_waktunya': 'badge-neutral',
    'ditangguhkan': 'badge-danger',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div className="animate-fade-in" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 4px 0', letterSpacing: '-0.03em' }}>
            Data Pegawai
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)', margin: 0 }}>
            Manajemen data kepegawaian • {pegawaiList.length} pegawai
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => fetchPegawai()} className="btn btn-ghost" title="Refresh">
            <RefreshCw style={{ width: 16, height: 16 }} />
          </button>
          <button onClick={() => setShowFilters(!showFilters)} className={`btn btn-ghost ${hasActiveFilters ? 'animate-pulse-glow' : ''}`}>
            <Filter style={{ width: 16, height: 16 }} />
            Filter
            {showFilters ? <ChevronUp style={{ width: 14, height: 14 }} /> : <ChevronDown style={{ width: 14, height: 14 }} />}
          </button>
          {isAdmin && (
            <>
              <button onClick={handleDownloadTemplate} className="btn btn-ghost" title="Download Template Excel">
                <FileDown style={{ width: 16, height: 16 }} />
                Template
              </button>
              <label className="btn btn-warning" style={{ cursor: 'pointer' }}>
                <Upload style={{ width: 16, height: 16 }} />
                {importing ? 'Importing...' : 'Import Excel'}
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleImportExcel}
                  style={{ display: 'none' }}
                  disabled={importing}
                />
              </label>
            </>
          )}
          <button onClick={handleExportExcel} className="btn btn-success" disabled={pegawaiList.length === 0}>
            <Download style={{ width: 16, height: 16 }} />
            Export Excel
          </button>
          {isAdmin && (
            <button
              onClick={() => {
                resetForm()
                setEditingPegawai(null)
                setShowForm(true)
              }}
              className="btn btn-primary"
            >
              <Plus style={{ width: 16, height: 16 }} />
              Tambah Pegawai
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass-card animate-fade-in" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0 }}>Filter Data</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="btn btn-ghost" style={{ padding: '4px 12px', fontSize: 12 }}>
                <X style={{ width: 14, height: 14 }} />
                Reset Filter
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label className="form-label">Cari</label>
              <div style={{ position: 'relative' }}>
                <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  placeholder="Nama atau NIP..."
                  value={filters.search || ''}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                />
              </div>
            </div>

            <div>
              <label className="form-label">Satuan Kerja</label>
              <select value={filters.satuan_kerja || ''} onChange={(e) => setFilters({ ...filters, satuan_kerja: e.target.value || undefined })} className="form-select">
                <option value="">Semua</option>
                {uniqueSatuanKerja.map(sk => <option key={sk} value={sk}>{sk}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label">Unit Utama</label>
              <select value={filters.unit_utama || ''} onChange={(e) => setFilters({ ...filters, unit_utama: e.target.value || undefined })} className="form-select">
                <option value="">Semua</option>
                {uniqueUnitUtama.map(uu => <option key={uu} value={uu}>{uu}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label">Golongan</label>
              <select value={filters.golongan || ''} onChange={(e) => setFilters({ ...filters, golongan: e.target.value || undefined })} className="form-select">
                <option value="">Semua</option>
                {uniqueGolongan.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label">Status Pegawai</label>
              <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })} className="form-select">
                <option value="">Semua</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Non Aktif</option>
                <option value="pensiun">Pensiun</option>
              </select>
            </div>

            <div>
              <label className="form-label">Status Kenaikan</label>
              <select value={filters.status_kenaikan || ''} onChange={(e) => setFilters({ ...filters, status_kenaikan: e.target.value || undefined })} className="form-select">
                <option value="">Semua</option>
                <option value="akan_naik">Akan Naik</option>
                <option value="sudah_naik">Sudah Naik</option>
                <option value="belum_waktunya">Belum Waktunya</option>
                <option value="ditangguhkan">Ditangguhkan</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="glass-card animate-fade-in-up" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <p style={{ color: 'var(--color-text-muted)', fontSize: 14, margin: 0 }}>Memuat data...</p>
          </div>
        ) : pegawaiList.length === 0 ? (
          <div className="empty-state">
            <Users style={{ width: 56, height: 56, margin: '0 auto 16px', color: 'var(--color-text-muted)', opacity: 0.3 }} />
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-text-secondary)', margin: '0 0 8px 0' }}>Belum ada data pegawai</h3>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: 0 }}>
              {isAdmin ? 'Tambahkan pegawai atau import dari file Excel' : 'Belum ada data yang tersedia'}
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
                  <th>TMT Gol Lama</th>
                  <th>Gol/Pangkat Baru</th>
                  <th>TMT Gol Baru</th>
                  <th>Status Kenaikan</th>
                  <th>Rekomendasi</th>
                  <th>Status</th>
                  <th>TMT Kenaikan</th>
                  <th>Satuan Kerja</th>
                  <th>Unit Utama</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pegawaiList.map((pegawai, idx) => (
                  <tr key={pegawai.id} className="animate-fade-in" style={{ animationDelay: `${idx * 0.02}s` }}>
                    <td>{pegawai.no}</td>
                    <td className="name-cell">{pegawai.nama}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{pegawai.nip}</td>
                    <td>{pegawai.jabatan}</td>
                    <td>{pegawai.golongan_lama} / {pegawai.pangkat_lama}</td>
                    <td>{pegawai.tmt_golongan_lama ? displayDate(pegawai.tmt_golongan_lama) : '-'}</td>
                    <td><span className="badge badge-info">{pegawai.golongan_baru} / {pegawai.pangkat_baru}</span></td>
                    <td>{pegawai.tmt_golongan_baru ? displayDate(pegawai.tmt_golongan_baru) : '-'}</td>
                    <td>
                      <span className={`badge ${statusKenaikanBadge[pegawai.status_kenaikan_pangkat] || 'badge-neutral'}`}>
                        {statusKenaikanLabel[pegawai.status_kenaikan_pangkat] || pegawai.status_kenaikan_pangkat}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${pegawai.rekomendasi_naik ? 'badge-success' : 'badge-neutral'}`}>
                        {pegawai.rekomendasi_naik ? 'Ya' : 'Tidak'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        pegawai.status === 'aktif' ? 'badge-success' :
                        pegawai.status === 'nonaktif' ? 'badge-neutral' :
                        'badge-info'
                      }`}>
                        {pegawai.status}
                      </span>
                    </td>
                    <td>{pegawai.tmt_kenaikan_pangkat ? displayDate(pegawai.tmt_kenaikan_pangkat) : '-'}</td>
                    <td>{pegawai.satuan_kerja}</td>
                    <td>{pegawai.unit_utama}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setShowDetail(pegawai)} className="btn-icon" title="Lihat Detail">
                          <Eye style={{ width: 16, height: 16 }} />
                        </button>
                        {isAdmin && (
                          <>
                            <button onClick={() => handleEdit(pegawai)} className="btn-icon" title="Edit" style={{ color: 'var(--color-accent-primary-hover)' }}>
                              <Edit2 style={{ width: 16, height: 16 }} />
                            </button>
                            <button onClick={() => handleDelete(pegawai.id, pegawai.nama)} className="btn-icon danger" title="Hapus">
                              <Trash2 style={{ width: 16, height: 16 }} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal-content animate-scale-in" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Detail Pegawai</h2>
              <button onClick={() => setShowDetail(null)} className="btn-icon"><X style={{ width: 20, height: 20 }} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  ['Nama', showDetail.nama],
                  ['NIP', showDetail.nip],
                  ['Jabatan', showDetail.jabatan],
                  ['Golongan Lama', showDetail.golongan_lama],
                  ['Pangkat Lama', showDetail.pangkat_lama],
                  ['TMT Golongan Lama', showDetail.tmt_golongan_lama ? displayDate(showDetail.tmt_golongan_lama) : '-'],
                  ['Golongan Baru', showDetail.golongan_baru],
                  ['Pangkat Baru', showDetail.pangkat_baru],
                  ['TMT Golongan Baru', showDetail.tmt_golongan_baru ? displayDate(showDetail.tmt_golongan_baru) : '-'],
                  ['Status Kenaikan', statusKenaikanLabel[showDetail.status_kenaikan_pangkat] || showDetail.status_kenaikan_pangkat],
                  ['Rekomendasi Naik', showDetail.rekomendasi_naik ? 'Ya' : 'Tidak'],
                  ['Status', showDetail.status],
                  ['TMT Kenaikan Pangkat', showDetail.tmt_kenaikan_pangkat ? displayDate(showDetail.tmt_kenaikan_pangkat) : '-'],
                  ['Satuan Kerja', showDetail.satuan_kerja],
                  ['Unit Utama', showDetail.unit_utama],
                ].map(([label, value]) => (
                  <div key={label as string} style={{ padding: 12, background: 'var(--color-bg-glass)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                    <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: '0 0 4px 0', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{label}</p>
                    <p style={{ fontSize: 14, color: 'var(--color-text-primary)', margin: 0, fontWeight: 500 }}>{value || '-'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content animate-scale-in" style={{ maxWidth: 900 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
                {editingPegawai ? 'Edit Pegawai' : 'Tambah Pegawai Baru'}
              </h2>
              <button onClick={() => setShowForm(false)} className="btn-icon"><X style={{ width: 20, height: 20 }} /></button>
            </div>

            <form onSubmit={handleSubmit} className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
                <div>
                  <label className="form-label">No</label>
                  <input type="number" value={formData.no} onChange={(e) => setFormData({ ...formData, no: parseInt(e.target.value) })} className="form-input" required />
                </div>
                <div>
                  <label className="form-label">Nama</label>
                  <input type="text" value={formData.nama} onChange={(e) => setFormData({ ...formData, nama: e.target.value })} className="form-input" required placeholder="Nama lengkap pegawai" />
                </div>
                <div>
                  <label className="form-label">NIP</label>
                  <input type="text" value={formData.nip} onChange={(e) => setFormData({ ...formData, nip: e.target.value })} className="form-input" required placeholder="Nomor Induk Pegawai" />
                </div>
                <div>
                  <label className="form-label">Jabatan</label>
                  <input type="text" value={formData.jabatan} onChange={(e) => setFormData({ ...formData, jabatan: e.target.value })} className="form-input" required placeholder="Jabatan pegawai" />
                </div>
                <div>
                  <label className="form-label">Golongan Lama</label>
                  <input type="text" value={formData.golongan_lama} onChange={(e) => setFormData({ ...formData, golongan_lama: e.target.value })} className="form-input" required placeholder="Contoh: III/a" />
                </div>
                <div>
                  <label className="form-label">Pangkat Lama</label>
                  <input type="text" value={formData.pangkat_lama} onChange={(e) => setFormData({ ...formData, pangkat_lama: e.target.value })} className="form-input" required placeholder="Contoh: Penata Muda" />
                </div>
                <div>
                  <label className="form-label">TMT Golongan Lama</label>
                  <input type="date" value={formData.tmt_golongan_lama} onChange={(e) => setFormData({ ...formData, tmt_golongan_lama: e.target.value })} className="form-input" required />
                </div>
                <div>
                  <label className="form-label">Golongan Baru</label>
                  <input type="text" value={formData.golongan_baru} onChange={(e) => setFormData({ ...formData, golongan_baru: e.target.value })} className="form-input" required placeholder="Contoh: III/b" />
                </div>
                <div>
                  <label className="form-label">Pangkat Baru</label>
                  <input type="text" value={formData.pangkat_baru} onChange={(e) => setFormData({ ...formData, pangkat_baru: e.target.value })} className="form-input" required placeholder="Contoh: Penata Muda Tk. I" />
                </div>
                <div>
                  <label className="form-label">TMT Golongan Baru</label>
                  <input type="date" value={formData.tmt_golongan_baru} onChange={(e) => setFormData({ ...formData, tmt_golongan_baru: e.target.value })} className="form-input" required />
                </div>
                <div>
                  <label className="form-label">Status Kenaikan Pangkat</label>
                  <select value={formData.status_kenaikan_pangkat} onChange={(e) => setFormData({ ...formData, status_kenaikan_pangkat: e.target.value as any })} className="form-select" required>
                    <option value="belum_waktunya">Belum Waktunya</option>
                    <option value="akan_naik">Akan Naik</option>
                    <option value="sudah_naik">Sudah Naik</option>
                    <option value="ditangguhkan">Ditangguhkan</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Status Pegawai</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="form-select" required>
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Non Aktif</option>
                    <option value="pensiun">Pensiun</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">TMT Kenaikan Pangkat</label>
                  <input type="date" value={formData.tmt_kenaikan_pangkat} onChange={(e) => setFormData({ ...formData, tmt_kenaikan_pangkat: e.target.value })} className="form-input" required />
                </div>
                <div>
                  <label className="form-label">Satuan Kerja</label>
                  <input type="text" value={formData.satuan_kerja} onChange={(e) => setFormData({ ...formData, satuan_kerja: e.target.value })} className="form-input" required placeholder="Satuan Kerja" />
                </div>
                <div>
                  <label className="form-label">Unit Utama</label>
                  <input type="text" value={formData.unit_utama} onChange={(e) => setFormData({ ...formData, unit_utama: e.target.value })} className="form-input" required placeholder="Unit Utama" />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 24 }}>
                  <input
                    type="checkbox"
                    id="rekomendasi"
                    checked={formData.rekomendasi_naik}
                    onChange={(e) => setFormData({ ...formData, rekomendasi_naik: e.target.checked })}
                    className="form-checkbox"
                  />
                  <label htmlFor="rekomendasi" style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                    Rekomendasi Naik Pangkat
                  </label>
                </div>
              </div>

              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-ghost">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPegawai ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default PegawaiPage
