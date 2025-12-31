'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Role, User } from '@/types/auth'

interface AuthContextType {
  user: User | null
  token: string | null
  refreshToken: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<any>
  logout: () => void
  refreshAccessToken: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    initializeAuth()

    // Set up axios interceptor for automatic token refresh
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config

        // If 403 and message indicates account is not active, logout immediately
        if (error.response?.status === 403) {
          const message = error.response.data?.message?.toLowerCase() || ''
          if (message.includes('not active') || message.includes('deactivated')) {
            toast.error('Your account/organization has been deactivated. Logging out...')
            clearAuth()
            return Promise.reject(error)
          }
        }

        // Don't retry if it's the refresh/login endpoint itself or already retried
        if (error.response?.status === 401 &&
          !originalRequest._retry &&
          !originalRequest.url?.includes('/auth/refresh') &&
          !originalRequest.url?.includes('/auth/login')) {
          originalRequest._retry = true

          try {
            await refreshAccessToken()
            // Retry the original request with new token
            return axios(originalRequest)
          } catch (refreshError) {
            // Refresh failed, logout user
            clearAuth()
            return Promise.reject(refreshError)
          }
        }

        return Promise.reject(error)
      }
    )

    return () => {
      axios.interceptors.response.eject(interceptor)
    }
  }, [])

  // Heartbeat to check organization status periodically
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (token && user && user.role !== 'SUPER_ADMIN') {
      interval = setInterval(async () => {
        try {
          const response = await axios.get('/api/auth/profile')
          if (!response.data.success) {
            clearAuth()
          }
        } catch (error: any) {
          if (error.response?.status === 403) {
            const message = error.response.data?.message?.toLowerCase() || ''
            if (message.includes('not active') || message.includes('deactivated')) {
              toast.error('Your organization has been deactivated. Logging out...')
              clearAuth()
            }
          }
        }
      }, 30000) // Check every 30 seconds
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [token, user])

  const initializeAuth = async () => {
    try {
      const storedToken = localStorage.getItem('token')
      const storedRefreshToken = localStorage.getItem('refreshToken')
      const storedUser = localStorage.getItem('user')

      if (storedToken && storedRefreshToken && storedUser) {
        try {
          setToken(storedToken)
          setRefreshToken(storedRefreshToken)
          setUser(JSON.parse(storedUser))

          // Set axios default header
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`

          // Don't verify immediately - let the interceptor handle it naturally
          // The first API call will trigger token refresh if needed
        } catch (parseError) {
          console.error('Error parsing stored user data:', parseError)
          // Only clear if data is corrupted
          clearAuth()
        }
      }
    } catch (error) {
      console.error('Auth initialization error:', error)
      // Don't clear auth on general errors - user might just have network issues
    } finally {
      setIsLoading(false)
    }
  }

  const refreshAccessToken = async () => {
    try {
      const storedRefreshToken = localStorage.getItem('refreshToken')
      if (!storedRefreshToken) {
        throw new Error('No refresh token available')
      }

      const response = await axios.post('/api/auth/refresh', {
        refreshToken: storedRefreshToken
      })

      if (response.data.success) {
        const { accessToken, refreshToken: newRefreshToken } = response.data.data

        setToken(accessToken)
        setRefreshToken(newRefreshToken)

        // Store in localStorage
        localStorage.setItem('token', accessToken)
        localStorage.setItem('refreshToken', newRefreshToken)

        // Set axios default header
        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`

        // Get updated user data
        const profileResponse = await axios.get('/api/auth/profile')
        if (profileResponse.data.success) {
          setUser(profileResponse.data.data)
        }
      } else {
        throw new Error('Token refresh failed')
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
      clearAuth()
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post('/api/auth/login', {
        email,
        password
      })

      if (response.data.success) {
        const { accessToken, refreshToken, user: userData } = response.data.data

        setToken(accessToken)
        setRefreshToken(refreshToken)
        setUser(userData)

        // Store in localStorage
        localStorage.setItem('token', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem('user', JSON.stringify(userData))

        // Set axios default header
        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`

        return response.data
      } else {
        throw new Error(response.data.message || 'Login failed')
      }
    } catch (error: any) {
      console.error('Login error:', error)
      throw error
    }
  }

  const logout = async () => {
    try {
      if (token) {
        await axios.post('/api/auth/logout')
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      clearAuth()
    }
  }

  const clearAuth = () => {
    setUser(null)
    setToken(null)
    setRefreshToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    delete axios.defaults.headers.common['Authorization']
  }

  const refreshTokenFunc = async () => {
    await refreshAccessToken()
  }

  const value: AuthContextType = {
    user,
    token,
    refreshToken,
    isLoading,
    login,
    logout,
    refreshAccessToken: refreshTokenFunc,
    isAuthenticated: !!user && !!token,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
