'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { Role } from '@/types/auth'

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading: isAuthenticating, user, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && user) {
      console.log('User already authenticated, redirecting...', user.role)
      switch (user.role) {
        case 'SUPER_ADMIN':
          router.push('/super-admin')
          break
        case 'EMPLOYER':
          router.push('/employer')
          break
        case 'EMPLOYEE':
          router.push('/employee')
          break
      }
    }
  }, [user, isLoading, router])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    try {
      const response = await login(data.email, data.password)

      console.log('Login response:', response) // Debug log

      if (response.success) {
        toast.success('Login successful!')

        // Redirect based on role from backend response
        const userRole = response.data?.user?.role || response.user?.role
        console.log('User role:', userRole) // Debug log

        switch (userRole) {
          case 'SUPER_ADMIN':
            router.push('/super-admin')
            break
          case 'EMPLOYER':
            router.push('/employer')
            break
          case 'EMPLOYEE':
            router.push('/employee')
            break
          default:
            toast.error('Unknown user role')
        }
      } else {
        toast.error(response.message || 'Login failed')
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Login failed. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Attendance System
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Login to continue
          </p>
        </div>

        <div className="bg-white shadow-lg rounded-lg p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                {...register('email')}
                type="email"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                {...register('password')}
                type="password"
                className="mb-2 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your password"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
              <div className="text-right mt-2">
                <button
                  type="button"
                  onClick={() => router.push('/forgot-password')}
                  className="text-sm text-blue-600 hover:text-blue-500 font-medium underline"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAuthenticating ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  'Sign In'
                )}
              </button>
            </div>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <h4 className="text-sm font-medium text-yellow-800">Demo Credentials:</h4>
            <div className="mt-2 text-sm text-yellow-700">
              <p><strong>Super Admin:</strong> jagan.kota2222@gmail.com / Jagan#123</p>
              <p><strong>Employer:</strong> employer@example.com / password</p>
              <p><strong>Employee:</strong> employee@example.com / password</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
