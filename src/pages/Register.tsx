import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Eye, EyeOff, Lock, Mail, User, CheckCircle, Shield, ArrowRight } from 'lucide-react'

const Register: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [nama, setNama] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (password !== confirmPassword) {
      setError('Password tidak cocok')
      return
    }

    if (password.length < 6) {
      setError('Password minimal 6 karakter')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await signUp(email, password, nama)
      
      if (error) {
        let errorMessage = error.message || 'Gagal membuat akun'
        if (error.message?.includes('already registered')) {
          errorMessage = 'Email sudah terdaftar. Silakan login.'
        } else if (error.message?.includes('weak password')) {
          errorMessage = 'Password terlalu lemah. Gunakan minimal 6 karakter.'
        } else if (error.message?.includes('valid email')) {
          errorMessage = 'Format email tidak valid.'
        }
        setError(errorMessage)
      } else {
        if (data?.user?.identities?.length === 0) {
          setSuccess('Akun berhasil dibuat! Silakan cek email Anda untuk konfirmasi.')
        } else if (data?.user) {
          setSuccess('Akun berhasil dibuat! Silakan login.')
          setTimeout(() => {
            navigate('/login')
          }, 2000)
        } else {
          setSuccess('Akun berhasil dibuat! Silakan login.')
          setTimeout(() => {
            navigate('/login')
          }, 2000)
        }
      }
    } catch (err: any) {
      setError('Terjadi kesalahan: ' + (err.message || 'Silakan coba lagi.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-bg">
      <div className="login-card animate-fade-in-up">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: 'var(--radius-lg)',
            background: 'var(--gradient-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
            boxShadow: '0 8px 30px rgba(99, 102, 241, 0.4)',
          }}>
            <Shield style={{ width: 32, height: 32, color: 'white' }} />
          </div>
          <h1 style={{ 
            fontSize: 32, 
            fontWeight: 800, 
            color: 'var(--color-text-primary)', 
            margin: '0 0 6px 0',
            letterSpacing: '-0.03em',
          }}>
            Daftar Akun
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)', margin: 0 }}>
            Buat akun baru untuk mengakses SIMPEG
          </p>
        </div>

        {error && (
          <div className="animate-fade-in" style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--color-danger-bg)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: 'var(--color-danger)',
            fontSize: 13,
          }}>
            {error}
          </div>
        )}

        {success && (
          <div className="animate-fade-in" style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--color-success-bg)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: 'var(--color-success)',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <CheckCircle style={{ width: 18, height: 18, flexShrink: 0 }} />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="form-label">Nama Lengkap</label>
            <div style={{ position: 'relative' }}>
              <User style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, height: 46 }}
                placeholder="Masukkan nama lengkap"
                required
              />
            </div>
          </div>

          <div>
            <label className="form-label">Email</label>
            <div style={{ position: 'relative' }}>
              <Mail style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, color: 'var(--color-text-muted)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, height: 46 }}
                placeholder="Masukkan email"
                required
              />
            </div>
          </div>

          <div>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, color: 'var(--color-text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, paddingRight: 48, height: 46 }}
                placeholder="Minimal 6 karakter"
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="btn-icon"
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}
              >
                {showPassword ? <EyeOff style={{ width: 18, height: 18 }} /> : <Eye style={{ width: 18, height: 18 }} />}
              </button>
            </div>
          </div>

          <div>
            <label className="form-label">Konfirmasi Password</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, color: 'var(--color-text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, height: 46 }}
                placeholder="Konfirmasi password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', height: 48, fontSize: 15, fontWeight: 600, marginTop: 4 }}
          >
            {loading ? (
              <div className="spinner spinner-sm" />
            ) : (
              <>
                Daftar
                <ArrowRight style={{ width: 18, height: 18 }} />
              </>
            )}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 14, color: 'var(--color-text-muted)' }}>
          Sudah punya akun?{' '}
          <Link to="/login" style={{ color: 'var(--color-accent-primary-hover)', fontWeight: 600, textDecoration: 'none' }}>
            Masuk di sini
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Register
