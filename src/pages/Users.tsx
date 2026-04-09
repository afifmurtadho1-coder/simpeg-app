import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers, updateUserRole, deleteUser, signUp } from '../lib/supabase'
import type { User } from '../types/index.js'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { Plus, Trash2, X, Shield, User as UserIcon, Search, RefreshCw, Crown, UserCheck } from 'lucide-react'

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const { isAdmin, user: currentUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    nama: '',
    role: 'user' as 'admin' | 'user',
  })

  useEffect(() => {
    if (!isAdmin) {
      navigate('/')
      return
    }
    fetchUsers()
  }, [isAdmin, navigate])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const { data, error } = await getUsers()
      if (error) throw error
      setUsers(data || [])
    } catch (error) {
      console.error('Error fetching users:', error)
      showToast('error', 'Gagal memuat data user')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { error } = await signUp(formData.email, formData.password, formData.nama)
      if (error) throw error

      setShowForm(false)
      setFormData({ email: '', password: '', nama: '', role: 'user' })
      fetchUsers()
      showToast('success', `User ${formData.nama} berhasil dibuat!`)
    } catch (error: any) {
      console.error('Error creating user:', error)
      showToast('error', 'Gagal membuat user: ' + error.message)
    }
  }

  const handleUpdateRole = async (userId: string, newRole: 'admin' | 'user', userName: string) => {
    try {
      const { error } = await updateUserRole(userId, newRole)
      if (error) throw error
      fetchUsers()
      showToast('success', `Role ${userName} diubah menjadi ${newRole}`)
    } catch (error) {
      console.error('Error updating role:', error)
      showToast('error', 'Gagal mengupdate role')
    }
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (userId === currentUser?.id) {
      showToast('error', 'Tidak bisa menghapus akun sendiri')
      return
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus user ${userName}?`)) return
    try {
      const { error } = await deleteUser(userId)
      if (error) throw error
      fetchUsers()
      showToast('success', `User ${userName} berhasil dihapus`)
    } catch (error) {
      console.error('Error deleting user:', error)
      showToast('error', 'Gagal menghapus user')
    }
  }

  const filteredUsers = users.filter(u => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (u.nama || '').toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
  })

  const adminCount = users.filter(u => u.role === 'admin').length
  const userCount = users.filter(u => u.role === 'user').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div className="animate-fade-in" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 4px 0', letterSpacing: '-0.03em' }}>
            Manajemen User
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)', margin: 0 }}>
            Kelola akses user aplikasi SIMPEG
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={fetchUsers} className="btn btn-ghost" title="Refresh">
            <RefreshCw style={{ width: 16, height: 16 }} />
          </button>
          <button onClick={() => setShowForm(true)} className="btn btn-primary">
            <Plus style={{ width: 16, height: 16 }} />
            Tambah User
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <div className="stat-card accent-info animate-fade-in-up stagger-1">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total User</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, lineHeight: 1 }}>{users.length}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-info-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserIcon style={{ width: 24, height: 24, color: 'var(--color-info)' }} />
            </div>
          </div>
        </div>

        <div className="stat-card accent-warning animate-fade-in-up stagger-2">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Admin</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-warning)', margin: 0, lineHeight: 1 }}>{adminCount}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-warning-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Crown style={{ width: 24, height: 24, color: 'var(--color-warning)' }} />
            </div>
          </div>
        </div>

        <div className="stat-card accent-success animate-fade-in-up stagger-3">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: '0 0 6px 0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>User Biasa</p>
              <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--color-success)', margin: 0, lineHeight: 1 }}>{userCount}</p>
            </div>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserCheck style={{ width: 24, height: 24, color: 'var(--color-success)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 400 }}>
        <Search style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, color: 'var(--color-text-muted)' }} />
        <input
          type="text"
          placeholder="Cari user berdasarkan nama atau email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="form-input"
          style={{ paddingLeft: 44, height: 44 }}
        />
      </div>

      {/* Users Table */}
      <div className="glass-card animate-fade-in-up" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <p style={{ color: 'var(--color-text-muted)', fontSize: 14, margin: 0 }}>Memuat data...</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Dibuat</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, idx) => (
                  <tr key={user.id} className="animate-fade-in" style={{ animationDelay: `${idx * 0.03}s` }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: 'var(--radius-full)',
                          background: user.role === 'admin' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {user.role === 'admin' ? (
                            <Shield style={{ width: 20, height: 20, color: '#a78bfa' }} />
                          ) : (
                            <UserIcon style={{ width: 20, height: 20, color: '#93c5fd' }} />
                          )}
                        </div>
                        <div>
                          <p className="name-cell" style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{user.nama || 'Unnamed'}</p>
                          {user.id === currentUser?.id && (
                            <span className="badge badge-purple" style={{ padding: '1px 6px', fontSize: 10, marginTop: 2 }}>Anda</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{user.email}</td>
                    <td>
                      <select
                        value={user.role}
                        onChange={(e) => handleUpdateRole(user.id, e.target.value as 'admin' | 'user', user.nama || user.email)}
                        className="form-select"
                        style={{ width: 130, padding: '6px 10px', fontSize: 13 }}
                        disabled={user.id === currentUser?.id}
                      >
                        <option value="user">👤 User</option>
                        <option value="admin">🛡️ Admin</option>
                      </select>
                    </td>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                      {user.created_at ? new Date(user.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                    </td>
                    <td>
                      <button
                        onClick={() => handleDeleteUser(user.id, user.nama || user.email)}
                        disabled={user.id === currentUser?.id}
                        className="btn-icon danger"
                        title={user.id === currentUser?.id ? 'Tidak bisa menghapus akun sendiri' : 'Hapus user'}
                        style={{ opacity: user.id === currentUser?.id ? 0.3 : 1 }}
                      >
                        <Trash2 style={{ width: 18, height: 18 }} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                      {searchTerm ? 'Tidak ada user yang cocok dengan pencarian' : 'Belum ada user'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content animate-scale-in" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Tambah User Baru</h2>
              <button onClick={() => setShowForm(false)} className="btn-icon"><X style={{ width: 20, height: 20 }} /></button>
            </div>

            <form onSubmit={handleCreateUser} className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="form-label">Nama Lengkap</label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="form-input"
                  required
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div>
                <label className="form-label">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="form-input"
                  required
                  placeholder="contoh@email.com"
                />
              </div>

              <div>
                <label className="form-label">Password</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="form-input"
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                />
                <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: '4px 0 0 0' }}>Minimal 6 karakter</p>
              </div>

              <div>
                <label className="form-label">Role / Akses</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'user' })}
                    style={{
                      padding: 16,
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${formData.role === 'user' ? 'var(--color-accent-primary)' : 'var(--color-border)'}`,
                      background: formData.role === 'user' ? 'rgba(99, 102, 241, 0.1)' : 'var(--color-bg-glass)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      textAlign: 'center',
                    }}
                  >
                    <UserIcon style={{ width: 24, height: 24, color: formData.role === 'user' ? 'var(--color-accent-primary-hover)' : 'var(--color-text-muted)', margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: '0 0 4px 0' }}>User</p>
                    <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: 0 }}>Hanya lihat data</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'admin' })}
                    style={{
                      padding: 16,
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${formData.role === 'admin' ? 'var(--color-accent-secondary)' : 'var(--color-border)'}`,
                      background: formData.role === 'admin' ? 'rgba(139, 92, 246, 0.1)' : 'var(--color-bg-glass)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      textAlign: 'center',
                    }}
                  >
                    <Shield style={{ width: 24, height: 24, color: formData.role === 'admin' ? '#a78bfa' : 'var(--color-text-muted)', margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: '0 0 4px 0' }}>Admin</p>
                    <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: 0 }}>Akses penuh</p>
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, paddingTop: 8 }}>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-ghost">
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Buat User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default UsersPage
