import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { 
  LayoutDashboard, 
  Users, 
  Settings, 
  LogOut,
  Menu,
  ChevronRight,
  Shield,
  User as UserIcon
} from 'lucide-react'

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut, isAdmin } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard, description: 'Ringkasan & Notifikasi' },
    { path: '/pegawai', label: 'Data Pegawai', icon: Users, description: 'Kelola Data PNS' },
    ...(isAdmin ? [{ path: '/users', label: 'Manajemen User', icon: Settings, description: 'Kelola Akses' }] : []),
  ]

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--color-bg-primary)' }}>
      {/* Sidebar */}
      <aside 
        className="sidebar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: 280,
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Logo */}
        <div style={{ padding: '28px 24px', borderBottom: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 'var(--radius-md)',
              background: 'var(--gradient-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
            }}>
              <Shield className="w-5 h-5" style={{ color: 'white' }} />
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                SIMPEG
              </h1>
              <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: 0, letterSpacing: '0.02em' }}>
                Sistem Informasi Pegawai
              </p>
            </div>
          </div>
        </div>
        
        {/* Navigation */}
        <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
          <div style={{ padding: '0 16px', marginBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-muted)' }}>
              Menu Utama
            </span>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
                style={{ margin: '2px 8px', borderRadius: 'var(--radius-sm)' }}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--radius-sm)',
                  background: isActive ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                }}>
                  <Icon style={{ width: 18, height: 18 }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: isActive ? 600 : 500 }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 1 }}>{item.description}</div>
                </div>
                {isActive && <ChevronRight style={{ width: 16, height: 16, opacity: 0.5 }} />}
              </Link>
            )
          })}
        </nav>

        {/* User Profile */}
        <div style={{ padding: 16, borderTop: '1px solid var(--color-border)' }}>
          <div style={{
            padding: 14,
            borderRadius: 'var(--radius-md)',
            background: 'rgba(255, 255, 255, 0.03)',
            marginBottom: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 'var(--radius-full)',
                background: user?.role === 'admin' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {user?.role === 'admin' ? (
                  <Shield style={{ width: 18, height: 18, color: '#a78bfa' }} />
                ) : (
                  <UserIcon style={{ width: 18, height: 18, color: '#93c5fd' }} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.nama || user?.email}
                </p>
                <p style={{ fontSize: 11, margin: 0 }}>
                  <span className={`badge ${user?.role === 'admin' ? 'badge-purple' : 'badge-info'}`} style={{ padding: '1px 8px' }}>
                    {user?.role === 'admin' ? 'Admin' : 'User'}
                  </span>
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="btn btn-danger"
            style={{ width: '100%', fontSize: 13 }}
          >
            <LogOut style={{ width: 16, height: 16 }} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Desktop Sidebar - always visible */}
      <style>{`
        @media (min-width: 1024px) {
          aside.sidebar {
            transform: translateX(0) !important;
          }
        }
      `}</style>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 40,
          }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        minWidth: 0,
        marginLeft: 0,
      }}>
        <style>{`
          @media (min-width: 1024px) {
            .main-content-wrapper {
              margin-left: 280px !important;
            }
          }
        `}</style>
        <div className="main-content-wrapper" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Mobile Header */}
          <header style={{
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            borderBottom: '1px solid var(--color-border)',
            background: 'var(--color-bg-glass)',
            backdropFilter: 'blur(20px)',
            position: 'sticky',
            top: 0,
            zIndex: 30,
          }}>
            <button
              onClick={() => setSidebarOpen(true)}
              className="btn-icon"
              style={{ display: 'block' }}
            >
              <Menu style={{ width: 22, height: 22 }} />
            </button>
            <style>{`
              @media (min-width: 1024px) {
                .mobile-menu-btn { display: none !important; }
              }
            `}</style>
            <h1 style={{ fontSize: 18, fontWeight: 700, flex: 1, margin: 0 }}>SIMPEG</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{user?.nama}</span>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-full)',
                background: 'var(--gradient-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 600,
                color: 'white',
              }}>
                {(user?.nama || user?.email || 'U')[0].toUpperCase()}
              </div>
            </div>
          </header>

          {/* Page content */}
          <main style={{ flex: 1, padding: 24, overflowX: 'hidden' }}>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

export default Layout
