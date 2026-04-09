import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import type { User } from '../types/index.js'
import { supabase, getCurrentUser, getUserProfile } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (email: string, password: string, nama: string) => Promise<{ data: any, error: any }>
  signOut: () => Promise<void>
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const isSigningIn = useRef(false)
  const currentUserRef = useRef<User | null>(null)
  
  // Keep ref in sync with state
  useEffect(() => {
    currentUserRef.current = user
  }, [user])

  // Load initial session
  useEffect(() => {
    const loadSession = async () => {
      try {
        console.log('Loading initial session...')
        const userData = await getCurrentUser()
        console.log('Initial session loaded:', userData?.email || 'No user')
        setUser(userData)
      } catch (err) {
        console.error('Error loading session:', err)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    loadSession()
  }, [])

  // Listen for auth changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event received:', event, 'has session:', !!session)
      
      // Skip if signIn() is handling it to avoid race condition
      if (isSigningIn.current) {
        console.log('Skipping auth event - signIn in progress')
        return
      }
      
      // Skip TOKEN_REFRESHED events to prevent session disruption during batch operations
      if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed - keeping current user state')
        return
      }
      
      if (event === 'SIGNED_IN' && session?.user) {
        console.log('SIGNED_IN event for:', session.user.email)
        try {
          const userData = await getUserProfile(session.user.id)
          setUser(userData)
        } catch (err) {
          console.error('Error fetching user after sign in:', err)
          // Don't reset user if we already have one (keep existing session)
          if (!currentUserRef.current) {
            setUser(null)
          }
        }
      } else if (event === 'SIGNED_OUT') {
        console.log('SIGNED_OUT event')
        setUser(null)
      } else if (event === 'USER_UPDATED' && session?.user) {
        console.log('USER_UPDATED event')
        try {
          const userData = await getUserProfile(session.user.id)
          setUser(userData)
        } catch (err) {
          console.error('Error fetching user on update:', err)
          // Keep existing user on error
        }
      } else if (event === 'INITIAL_SESSION') {
        // Only update if we don't already have a user (prevents overwriting during batch ops)
        if (!currentUserRef.current && session?.user) {
          console.log('Initial session with user:', session.user.email)
          try {
            const userData = await getUserProfile(session.user.id)
            setUser(userData)
          } catch (err) {
            console.error('Error fetching user on initial session:', err)
          }
        } else {
          console.log('Initial session - keeping existing user state')
        }
      } else {
        // Handle other events - keep current state
        console.log('Auth event:', event, '- keeping current state unless signed out')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string): Promise<boolean> => {
    console.log('SignIn called with:', email)
    isSigningIn.current = true
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      
      if (error) {
        console.error('Sign in API error:', error.message)
        // Throw with a user-friendly message
        const msg = error.message?.includes('Invalid login')
          ? 'Email atau password salah'
          : error.message?.includes('Email not confirmed')
          ? 'Email belum dikonfirmasi. Cek inbox email Anda.'
          : error.message || 'Gagal login. Silakan coba lagi.'
        throw new Error(msg)
      }
      
      if (!data?.user) {
        console.error('No user returned from sign in')
        throw new Error('Gagal mendapatkan data user')
      }
      
      console.log('Sign in API success for:', data.user.email)
      
      // Fetch user profile directly (avoid calling getUser which deadlocks)
      const userData = await getUserProfile(data.user.id)
      console.log('User profile loaded:', userData.email, 'role:', userData.role)
      setUser(userData)
      return true
      

    } catch (err: any) {
      console.error('Sign in exception:', err?.message || err)
      // Re-throw so Login.tsx can display the actual error
      throw err
    } finally {
      isSigningIn.current = false
    }
  }

  const signUp = async (email: string, password: string, nama: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nama } }
      })
      return { data, error }
    } catch (err: any) {
      console.error('Sign up exception:', err)
      return { data: null, error: err }
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
    } catch (err) {
      console.error('Sign out error:', err)
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signUp,
      signOut,
      isAdmin: user?.role === 'admin'
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
