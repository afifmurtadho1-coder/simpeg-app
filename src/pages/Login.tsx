import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Eye, EyeOff, Lock, Mail, Shield, ArrowRight } from 'lucide-react'

const Login: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true })
    }
  }, [user, authLoading, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    console.log('Login attempt for:', email)

    try {
      const success = await signIn(email, password)
      console.log('SignIn result:', success)
      if (success) {
        console.log('Login success, navigating...')
        navigate('/', { replace: true })
      } else {
        setError('Email atau password salah')
      }
    } catch (err: any) {
      console.error('Login catch error:', err)
      setError(err?.message || 'Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-bg">
      <div className="login-card animate-fade-in-up">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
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
            SIMPEG
          </h1>
          <p style={{ 
            fontSize: 14, 
            color: 'var(--color-text-muted)', 
            margin: 0,
            letterSpacing: '0.02em',
          }}>
            Sistem Informasi Manajemen Pegawai
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="animate-fade-in" style={{
            marginBottom: 20,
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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label className="form-label">Email</label>
            <div style={{ position: 'relative' }}>
              <Mail style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 18,
                height: 18,
                color: 'var(--color-text-muted)',
              }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, height: 48 }}
                placeholder="Masukkan email"
                required
              />
            </div>
          </div>

          <div>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 18,
                height: 18,
                color: 'var(--color-text-muted)',
              }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                style={{ paddingLeft: 44, paddingRight: 48, height: 48 }}
                placeholder="Masukkan password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="btn-icon"
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              >
                {showPassword ? <EyeOff style={{ width: 18, height: 18 }} /> : <Eye style={{ width: 18, height: 18 }} />}
              </button>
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
                Masuk
                <ArrowRight style={{ width: 18, height: 18 }} />
              </>
            )}
          </button>
        </form>

        <div style={{ marginTop: 28, textAlign: 'center', fontSize: 14, color: 'var(--color-text-muted)' }}>
          Belum punya akun?{' '}
          <Link to="/register" style={{ 
            color: 'var(--color-accent-primary-hover)', 
            fontWeight: 600, 
            textDecoration: 'none',
          }}>
            Daftar di sini
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login
