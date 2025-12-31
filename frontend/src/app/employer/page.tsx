'use client'

import React from 'react'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  X,
  Download,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Calendar as CalendarLucide,
  Filter
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Employee } from '@/types/employee'
import axios from 'axios'
import toast from 'react-hot-toast'
import FaceCapture from '@/components/FaceCapture'
import CameraTest from '@/components/CameraTest'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isWeekend,
  setMonth,
  setYear
} from 'date-fns'
import AttendanceCamera from '@/components/AttendanceCamera'
import {
  UserGroupIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ClockIcon,
  CalendarIcon,
  CameraIcon,
} from '@heroicons/react/24/outline'

export default function EmployerPage() {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'register' | 'view' | 'timings' | 'camera' | 'calendar'>('register')
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showEdit, setShowEdit] = useState(false)

  useEffect(() => {
    if (isLoading) return

    if (!user || user.role !== 'EMPLOYER') {
      router.push('/')
      return
    }
    fetchEmployees()
  }, [user, isLoading, router])

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('/api/employees')
      if (response.data.success) {
        setEmployees(response.data.data.employees)
      }
    } catch (error) {
      toast.error('Failed to fetch employees')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    // Optimistic update - update UI immediately
    setEmployees(prevEmployees =>
      prevEmployees.map(emp =>
        emp.id === id ? { ...emp, status: newStatus as Employee['status'] } : emp
      )
    )

    try {
      const response = await axios.put(`/api/employees/${id}`, {
        status: newStatus
      })

      if (response.data.success) {
        // Toast is shown in the modal, don't duplicate
        // Fetch fresh data to ensure sync
        fetchEmployees()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update status')
      // Revert on error
      fetchEmployees()
    }
  }

  const handleDeleteEmployee = async (employeeId: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return
    try {
      const response = await axios.delete(`/api/employees/${employeeId}`)
      if (response.data.success) {
        toast.success('Employee deleted successfully')
        fetchEmployees()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete employee')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800'
      case 'INACTIVE':
        return 'bg-red-100 text-red-800'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Employer Dashboard</h1>
              <p className="text-gray-600">Manage employees and track attendance</p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Welcome, {user?.email}</span>
              <button
                onClick={logout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-all hover:shadow-md"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('register')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'register'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Register Employee
            </button>
            <button
              onClick={() => setActiveTab('view')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'view'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              View Employees
            </button>
            <button
              onClick={() => setActiveTab('timings')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'timings'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Employee Timings
            </button>
            <button
              onClick={() => setActiveTab('camera')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'camera'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Open Camera
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'calendar'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Calendar
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'register' && (
          <RegisterEmployeeForm
            onSuccess={() => {
              fetchEmployees()
              setActiveTab('view')
            }}
          />
        )}

        {activeTab === 'view' && (
          <ViewEmployees
            employees={employees}
            onStatusChange={handleStatusChange}
            onShowDetails={(emp) => {
              setSelectedEmployee(emp)
              setShowDetails(true)
            }}
            onEdit={(emp) => {
              setSelectedEmployee(emp)
              setShowEdit(true)
            }}
            onDelete={handleDeleteEmployee}
          />
        )}

        {activeTab === 'timings' && (
          <EmployeeTimings employees={employees} />
        )}

        {activeTab === 'camera' && (
          <AttendanceCamera />
        )}

        {activeTab === 'calendar' && (
          <CalendarManagement />
        )}
      </div>

      {/* Modals */}
      {showDetails && selectedEmployee && (
        <EmployeeDetailsModal
          employee={selectedEmployee}
          onClose={() => setShowDetails(false)}
          onStatusChange={handleStatusChange}
          onDelete={handleDeleteEmployee}
          onUpdate={fetchEmployees}
        />
      )}

      {showEdit && selectedEmployee && (
        <EditEmployeeModal
          employee={selectedEmployee}
          onClose={() => setShowEdit(false)}
          onUpdate={() => {
            fetchEmployees()
            setShowEdit(false)
          }}
        />
      )}
    </div>
  )
}

// Register Employee Form Component
function RegisterEmployeeForm({ onSuccess }: { onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    employeeId: '',
    fullName: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    pincode: '',
    joinDate: '',
    loginTime: '',
    logoutTime: '',
  })
  const [loading, setLoading] = useState(false)
  const [showFaceCapture, setShowFaceCapture] = useState(false)
  const [faceImage, setFaceImage] = useState<string | null>(null)

  const handleFaceCapture = (imageData: string) => {
    setFaceImage(imageData)
    toast.success('Face captured successfully!')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate password length
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long')
      const passwordField = document.getElementById('password') as HTMLInputElement
      passwordField?.focus()
      return
    }

    // Validate phone number (must be exactly 10 digits)
    const phoneDigits = formData.phone.replace(/\D/g, '')
    if (phoneDigits.length !== 10) {
      toast.error('Phone number must be exactly 10 digits')
      const phoneField = document.getElementById('phone') as HTMLInputElement
      phoneField?.focus()
      return
    }

    if (!faceImage) {
      toast.error('Please capture employee face photo')
      return
    }

    setLoading(true)

    try {
      const submitData = {
        ...formData,
        faceImage: faceImage
      }
      const response = await axios.post('/api/employees', submitData)
      if (response.data.success) {
        toast.success('Employee registered successfully!')
        onSuccess()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to register employee')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target

    // For phone field, only allow numeric digits (max 10)
    if (name === 'phone') {
      const numericValue = value.replace(/\D/g, '').slice(0, 10)
      setFormData({
        ...formData,
        [name]: numericValue,
      })
    }
    // For pincode field, only allow numeric digits (max 6)
    else if (name === 'pincode') {
      const numericValue = value.replace(/\D/g, '').slice(0, 6)
      setFormData({
        ...formData,
        [name]: numericValue,
      })
    }
    else {
      setFormData({
        ...formData,
        [name]: value,
      })
    }
  }

  return (
    <>
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
            Register New Employee
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="employeeId" className="block text-sm font-medium text-gray-700">
                  Employee ID *
                </label>
                <input
                  type="text"
                  name="employeeId"
                  id="employeeId"
                  required
                  value={formData.employeeId}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="e.g., EMP001"
                />
              </div>

              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  id="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password * (min 6 characters)
                </label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="Minimum 6 characters"
                />
                <p className="text-xs mt-1">
                  <span className={`font-bold ${formData.password.length === 0 ? 'char-counter-gray' :
                    formData.password.length >= 6 ? 'char-counter-green' :
                      'char-counter-red'
                    }`}>
                    {formData.password.length} characters
                  </span>
                </p>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                  Phone Number * (10 digits)
                </label>
                <input
                  type="tel"
                  name="phone"
                  id="phone"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={formData.phone}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="10 digit mobile number"
                />
                <p className="text-xs mt-1">
                  <span className={`font-bold ${formData.phone.length === 0 ? 'char-counter-gray' :
                    formData.phone.length === 10 ? 'char-counter-green' :
                      'char-counter-red'
                    }`}>
                    {formData.phone.length} digits
                  </span>
                </p>
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address *
                </label>
                <input
                  type="text"
                  name="address"
                  id="address"
                  required
                  value={formData.address}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="pincode" className="block text-sm font-medium text-gray-700">
                  Pincode * (6 digits)
                </label>
                <input
                  type="text"
                  name="pincode"
                  id="pincode"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="6 digit pincode"
                />
                <p className="text-xs mt-1">
                  <span className={`font-bold ${formData.pincode.length === 0 ? 'char-counter-gray' :
                    formData.pincode.length === 6 ? 'char-counter-green' :
                      'char-counter-red'
                    }`}>
                    {formData.pincode.length} digits
                  </span>
                </p>
              </div>

              <div>
                <label htmlFor="joinDate" className="block text-sm font-medium text-gray-700">
                  Joining Date *
                </label>
                <input
                  type="date"
                  name="joinDate"
                  id="joinDate"
                  required
                  value={formData.joinDate}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="loginTime" className="block text-sm font-medium text-gray-700">
                  Login Time
                </label>
                <input
                  type="time"
                  name="loginTime"
                  id="loginTime"
                  value={formData.loginTime}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="logoutTime" className="block text-sm font-medium text-gray-700">
                  Logout Time
                </label>
                <input
                  type="time"
                  name="logoutTime"
                  id="logoutTime"
                  value={formData.logoutTime}
                  onChange={handleChange}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            {/* Face Capture Section */}
            <div className="border-t pt-6">
              <h4 className="text-md font-medium text-gray-900 mb-4">Employee Face Photo</h4>
              <div className="space-y-4">
                {faceImage ? (
                  <div className="flex items-center space-x-4">
                    <img
                      src={faceImage}
                      alt="Captured face"
                      className="w-24 h-24 rounded-full object-cover border-2 border-green-500"
                    />
                    <div>
                      <p className="text-sm text-green-600 font-medium">Face captured successfully</p>
                      <button
                        type="button"
                        onClick={() => setShowFaceCapture(true)}
                        className="text-sm text-blue-600 hover:text-blue-500 mt-1"
                      >
                        Retake photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                    <CameraIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No face photo captured</h3>
                    <p className="mt-1 text-sm text-gray-500">Capture a photo of the employee's face for attendance verification</p>
                    <button
                      type="button"
                      onClick={() => setShowFaceCapture(true)}
                      className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                    >
                      Capture Face Photo
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onSuccess}
                className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {loading ? 'Registering...' : 'Register Employee'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Face Capture Modal */}
      {showFaceCapture && (
        <FaceCapture
          onCapture={handleFaceCapture}
          onClose={() => setShowFaceCapture(false)}
          title="Capture Employee Face Photo"
        />
      )}
    </>
  )
}

// View Employees Component
function ViewEmployees({
  employees,
  onStatusChange,
  onShowDetails,
  onEdit,
  onDelete
}: {
  employees: Employee[]
  onStatusChange: (id: string, status: string) => void
  onShowDetails: (emp: Employee) => void
  onEdit: (emp: Employee) => void
  onDelete: (id: string) => void
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showStatsDropdown, setShowStatsDropdown] = useState(false)
  const statsDropdownRef = useRef<HTMLDivElement>(null)

  // Close stats dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statsDropdownRef.current && !statsDropdownRef.current.contains(event.target as Node)) {
        setShowStatsDropdown(false)
      }
    }

    if (showStatsDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showStatsDropdown])
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING'>('ALL')

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800'
      case 'INACTIVE':
        return 'bg-red-100 text-red-800'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  // Calculate stats
  const stats = {
    total: employees.length,
    active: employees.filter(e => e.status === 'ACTIVE').length,
    inactive: employees.filter(e => e.status === 'INACTIVE').length,
    pending: employees.filter(e => e.status === 'PENDING').length
  }

  // Filter employees based on search and status
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === 'ALL' || emp.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleStatusFilter = (filter: 'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING') => {
    setStatusFilter(filter)
    setShowStatsDropdown(false)
  }

  // Get suggestions for autocomplete
  const suggestions = searchQuery.trim()
    ? employees.filter(emp =>
      emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 5)
    : []

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        {/* Header with Search and Stats */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Employees
          </h3>

          <div className="flex items-center space-x-4">
            {/* Total Employees Dropdown */}
            <div className="relative" ref={statsDropdownRef}>
              <button
                onClick={() => setShowStatsDropdown(!showStatsDropdown)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                {statusFilter === 'ALL' ? `Total Employees: ${stats.total}` :
                  statusFilter === 'ACTIVE' ? `Active: ${stats.active}` :
                    statusFilter === 'INACTIVE' ? `Inactive: ${stats.inactive}` :
                      `Pending: ${stats.pending}`}
              </button>

              {showStatsDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                  <div className="py-1" role="menu">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-sm font-semibold text-gray-900">Employee Breakdown</p>
                    </div>
                    <button
                      onClick={() => handleStatusFilter('ALL')}
                      className={`w-full px-4 py-2 hover:bg-gray-50 ${statusFilter === 'ALL' ? 'bg-blue-50' : ''}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-700">Total</span>
                        <span className="text-sm font-semibold text-gray-900">{stats.total}</span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleStatusFilter('ACTIVE')}
                      className={`w-full px-4 py-2 hover:bg-gray-50 ${statusFilter === 'ACTIVE' ? 'bg-green-50' : ''}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-green-700">Active</span>
                        <span className="text-sm font-semibold text-green-600">{stats.active}</span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleStatusFilter('INACTIVE')}
                      className={`w-full px-4 py-2 hover:bg-gray-50 ${statusFilter === 'INACTIVE' ? 'bg-red-50' : ''}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-red-700">Inactive</span>
                        <span className="text-sm font-semibold text-red-600">{stats.inactive}</span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleStatusFilter('PENDING')}
                      className={`w-full px-4 py-2 hover:bg-gray-50 ${statusFilter === 'PENDING' ? 'bg-yellow-50' : ''}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-yellow-700">Pending</span>
                        <span className="text-sm font-semibold text-yellow-600">{stats.pending}</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search by ID or name"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setShowSuggestions(true)
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="block w-64 pl-3 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>

              {/* Autocomplete Suggestions */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
                  {suggestions.map((emp) => (
                    <div
                      key={emp.id}
                      onClick={() => {
                        setSearchQuery(emp.fullName)
                        setShowSuggestions(false)
                      }}
                      className="cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-blue-50"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{emp.fullName}</span>
                        <span className="text-xs text-gray-500">ID: {emp.employeeId}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="text-center py-12">
            <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              {searchQuery ? 'No employees found' : 'No employees'}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchQuery ? 'Try a different search term.' : 'Get started by registering a new employee.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
                          {employee.faceImage ? (
                            <img
                              src={employee.faceImage}
                              alt={employee.fullName}
                              className="h-10 w-10 rounded-full object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                              {employee.fullName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{employee.fullName}</div>
                          <div className="text-sm text-gray-500">ID: {employee.employeeId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{employee.email}</div>
                      <div className="text-sm text-gray-500">{employee.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(employee.status)}`}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => onShowDetails(employee)}
                          className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors"
                          title="View Details"
                        >
                          Info
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// Employee Details Modal Component with comprehensive information
function EmployeeDetailsModal({
  employee,
  onClose,
  onStatusChange,
  onDelete,
  onUpdate
}: {
  employee: Employee,
  onClose: () => void,
  onStatusChange: (id: string, status: string) => void,
  onDelete: (id: string) => void,
  onUpdate: () => void
}) {
  const [activeTab, setActiveTab] = useState<'personal' | 'education' | 'employment'>('personal')
  const [isEditMode, setIsEditMode] = useState(false)
  const [isEducationEditMode, setIsEducationEditMode] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<'ACTIVE' | 'INACTIVE' | 'PENDING'>(employee.status as 'ACTIVE' | 'INACTIVE' | 'PENDING')
  const [formData, setFormData] = useState({
    fullName: employee.fullName,
    phone: employee.phone,
    address: employee.address || '',
    pincode: employee.pincode || '',
    loginTime: employee.loginTime || '',
    logoutTime: employee.logoutTime || '',
  })
  const [educationList, setEducationList] = useState<Array<{
    degree: string
    field: string
    institution: string
    startYear: string
    endYear: string
    cgpa: string
  }>>([])
  const [currentEducation, setCurrentEducation] = useState({
    degree: '',
    field: '',
    institution: '',
    startYear: '',
    endYear: '',
    cgpa: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSave = async () => {
    setLoading(true)
    try {
      const response = await axios.put(`/api/employees/${employee.id}`, formData)
      if (response.data.success) {
        toast.success('Employee updated successfully')
        setIsEditMode(false) // Exit edit mode - fields become read-only
        // Update parent component's employee list
        onUpdate()
        // Keep modal open but in view mode
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update employee')
    } finally {
      setLoading(false)
    }
  }

  const handleFieldChange = (field: string, value: string) => {
    // For phone field, only allow numeric digits (max 10)
    if (field === 'phone') {
      const numericValue = value.replace(/\D/g, '').slice(0, 10)
      setFormData({ ...formData, [field]: numericValue })
    }
    // For pincode field, only allow numeric digits (max 6)
    else if (field === 'pincode') {
      const numericValue = value.replace(/\D/g, '').slice(0, 6)
      setFormData({ ...formData, [field]: numericValue })
    }
    else {
      setFormData({ ...formData, [field]: value })
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div className="inline-block align-middle bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
                <UserGroupIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                  Employee Details - {employee.fullName}
                </h3>

                {/* Tabs */}
                <div className="mt-4 border-b border-gray-200">
                  <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    <button
                      onClick={() => setActiveTab('personal')}
                      className={`${activeTab === 'personal'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                    >
                      Personal Information
                    </button>
                    <button
                      onClick={() => setActiveTab('education')}
                      className={`${activeTab === 'education'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                    >
                      Education
                    </button>
                    <button
                      onClick={() => setActiveTab('employment')}
                      className={`${activeTab === 'employment'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                    >
                      Employment History
                    </button>
                  </nav>
                </div>

                {/* Tab Content */}
                <div className="mt-4 max-h-96 overflow-y-auto">
                  {activeTab === 'personal' && (
                    <React.Fragment>
                      {/* Edit Mode Banner */}
                      {isEditMode && (
                        <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-3">
                          <div className="flex items-center">
                            <div className="flex-shrink-0">
                              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div className="ml-3">
                              <p className="text-sm text-yellow-700 font-medium">Edit Mode Active - Make your changes and click Save</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Edit/Cancel Buttons */}
                      {currentStatus === 'INACTIVE' && !isEditMode && (
                        <div className="mb-4 flex justify-end">
                          <button
                            onClick={() => setIsEditMode(true)}
                            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700"
                          >
                            Edit Employee
                          </button>
                        </div>
                      )}

                      {isEditMode && (
                        <div className="mb-4 flex justify-end space-x-2">
                          <button
                            onClick={() => {
                              setIsEditMode(false)
                              // Reset form data
                              setFormData({
                                fullName: employee.fullName,
                                phone: employee.phone,
                                address: employee.address || '',
                                pincode: employee.pincode || '',
                                loginTime: employee.loginTime || '',
                                logoutTime: employee.logoutTime || '',
                              })
                            }}
                            className="px-4 py-2 bg-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-400"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSave}
                            disabled={loading}
                            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 disabled:opacity-50"
                          >
                            {loading ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Full Name</p>
                          {isEditMode ? (
                            <input
                              type="text"
                              value={formData.fullName}
                              onChange={(e) => handleFieldChange('fullName', e.target.value)}
                              className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                            />
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.fullName}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Employee ID</p>
                          <p className="text-sm font-semibold text-gray-900">{employee.employeeId}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Email</p>
                          <p className="text-sm font-semibold text-gray-900">{employee.email}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Phone</p>
                          {isEditMode ? (
                            <React.Fragment>
                              <input
                                type="tel"
                                value={formData.phone}
                                maxLength={10}
                                onChange={(e) => handleFieldChange('phone', e.target.value)}
                                className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                              />
                              <p className={`text-xs mt-1 font-bold ${formData.phone.length === 0 ? 'char-counter-gray' :
                                formData.phone.length === 10 ? 'char-counter-green' :
                                  'char-counter-red'
                                }`}>
                                {formData.phone.length} digits
                              </p>
                            </React.Fragment>
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.phone}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Address</p>
                          {isEditMode ? (
                            <input
                              type="text"
                              value={formData.address}
                              onChange={(e) => handleFieldChange('address', e.target.value)}
                              className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                            />
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.address || 'N/A'}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Pincode</p>
                          {isEditMode ? (
                            <React.Fragment>
                              <input
                                type="text"
                                value={formData.pincode}
                                maxLength={6}
                                onChange={(e) => handleFieldChange('pincode', e.target.value)}
                                className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                              />
                              <p className={`text-xs mt-1 font-bold ${formData.pincode.length === 0 ? 'char-counter-gray' :
                                formData.pincode.length === 6 ? 'char-counter-green' :
                                  'char-counter-red'
                                }`}>
                                {formData.pincode.length} digits
                              </p>
                            </React.Fragment>
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.pincode || 'N/A'}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Joining Date</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {employee.joinDate ? new Date(employee.joinDate).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Status</p>
                          <select
                            value={currentStatus}
                            disabled={isEditMode}
                            onChange={(e) => {
                              const newStatus = e.target.value as 'ACTIVE' | 'INACTIVE' | 'PENDING'
                              setCurrentStatus(newStatus)
                              onStatusChange(employee.id, newStatus)

                              // Show colored toast based on status
                              if (newStatus === 'ACTIVE') {
                                toast.success(`Employee status updated to ${newStatus}`, {
                                  style: { background: '#10B981', color: 'white' }
                                })
                              } else if (newStatus === 'INACTIVE') {
                                toast.error(`Employee status updated to ${newStatus}`, {
                                  style: { background: '#EF4444', color: 'white' }
                                })
                              } else {
                                toast(`Employee status updated to ${newStatus}`, {
                                  icon: '⏳',
                                  style: { background: '#F59E0B', color: 'white' }
                                })
                              }
                            }}
                            className={`mt-1 text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 ${isEditMode ? 'bg-gray-100 cursor-not-allowed' : ''
                              }`}
                          >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                            <option value="PENDING">Pending</option>
                          </select>
                          {isEditMode && (
                            <p className="text-xs text-gray-500 italic mt-1">
                              Save or cancel your edits to change status
                            </p>
                          )}
                        </div>

                        {currentStatus === 'INACTIVE' && (
                          <div>
                            <p className="text-xs text-gray-500 uppercase">Inactivate Date</p>
                            <p className="text-sm font-semibold text-red-600">
                              {new Date().toLocaleDateString()}
                            </p>
                          </div>
                        )}

                        <div>
                          <p className="text-xs text-gray-500 uppercase">Login Time</p>
                          {isEditMode ? (
                            <input
                              type="time"
                              value={formData.loginTime}
                              onChange={(e) => handleFieldChange('loginTime', e.target.value)}
                              className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                            />
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.loginTime || 'N/A'}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase">Logout Time</p>
                          {isEditMode ? (
                            <input
                              type="time"
                              value={formData.logoutTime}
                              onChange={(e) => handleFieldChange('logoutTime', e.target.value)}
                              className="mt-1 text-sm font-semibold text-gray-900 border border-blue-300 rounded px-2 py-1 w-full focus:outline-none focus:border-blue-500"
                            />
                          ) : (
                            <p className="text-sm font-semibold text-gray-900">{employee.logoutTime || 'N/A'}</p>
                          )}
                        </div>
                      </div>
                    </React.Fragment>
                  )}

                  {activeTab === 'education' && (
                    <div className="space-y-4">
                      {/* Edit Education Button */}
                      {!isEducationEditMode && (
                        <div className="flex justify-end mb-4">
                          <button
                            onClick={() => setIsEducationEditMode(true)}
                            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700"
                          >
                            Edit Education
                          </button>
                        </div>
                      )}

                      {isEducationEditMode && (
                        <div className="mb-4 flex justify-between items-center">
                          <button
                            onClick={() => {
                              // Add current education to list
                              if (currentEducation.degree && currentEducation.field && currentEducation.institution) {
                                setEducationList([...educationList, currentEducation])
                                setCurrentEducation({
                                  degree: '',
                                  field: '',
                                  institution: '',
                                  startYear: '',
                                  endYear: '',
                                  cgpa: '',
                                })
                                toast.success('Education added! Add another or save.')
                              } else {
                                toast.error('Please fill required fields (Degree, Field, Institution)')
                              }
                            }}
                            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
                          >
                            + Add Another Education
                          </button>

                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setIsEducationEditMode(false)
                                setCurrentEducation({
                                  degree: '',
                                  field: '',
                                  institution: '',
                                  startYear: '',
                                  endYear: '',
                                  cgpa: '',
                                })
                              }}
                              className="px-4 py-2 bg-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-400"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                // Add current education if filled, then save all
                                if (currentEducation.degree && currentEducation.field && currentEducation.institution) {
                                  setEducationList([...educationList, currentEducation])
                                }
                                toast.success('All education details saved!')
                                setIsEducationEditMode(false)
                                setCurrentEducation({
                                  degree: '',
                                  field: '',
                                  institution: '',
                                  startYear: '',
                                  endYear: '',
                                  cgpa: '',
                                })
                              }}
                              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700"
                            >
                              Save All
                            </button>
                          </div>
                        </div>
                      )}

                      {isEducationEditMode ? (
                        // Edit Mode - Show Form
                        <div className="space-y-4">
                          {educationList.length > 0 && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                              <p className="text-sm text-green-800 font-medium">
                                ✓ {educationList.length} education{educationList.length > 1 ? 's' : ''} added
                              </p>
                            </div>
                          )}

                          <div className="bg-white p-4 border border-blue-300 rounded-lg">
                            <h4 className="text-sm font-semibold text-gray-900 mb-4">Add Education Details</h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Degree *</label>
                                <input
                                  type="text"
                                  value={currentEducation.degree}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, degree: e.target.value })}
                                  placeholder="e.g., Bachelor's Degree"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Field of Study *</label>
                                <input
                                  type="text"
                                  value={currentEducation.field}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, field: e.target.value })}
                                  placeholder="e.g., Computer Science"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-700 mb-1">Institution *</label>
                                <input
                                  type="text"
                                  value={currentEducation.institution}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, institution: e.target.value })}
                                  placeholder="e.g., University Name"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Start Year</label>
                                <input
                                  type="number"
                                  value={currentEducation.startYear}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, startYear: e.target.value })}
                                  placeholder="2018"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">End Year</label>
                                <input
                                  type="number"
                                  value={currentEducation.endYear}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, endYear: e.target.value })}
                                  placeholder="2022"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">CGPA/Percentage</label>
                                <input
                                  type="text"
                                  value={currentEducation.cgpa}
                                  onChange={(e) => setCurrentEducation({ ...currentEducation, cgpa: e.target.value })}
                                  placeholder="8.5/10 or 85%"
                                  className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View Mode - Show All Saved Educations or Placeholder
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h4 className="text-sm font-semibold text-gray-900 mb-3">Education Qualifications</h4>
                          <div className="space-y-3">
                            <div className="border-l-4 border-blue-500 pl-4">
                              <p className="text-sm font-medium text-gray-900">Bachelor's Degree</p>
                              <p className="text-xs text-gray-600">Computer Science Engineering</p>
                              <p className="text-xs text-gray-500">University Name • 2018 - 2022</p>
                              <p className="text-xs text-gray-500">CGPA: 8.5/10</p>
                            </div>
                            <div className="border-l-4 border-green-500 pl-4">
                              <p className="text-sm font-medium text-gray-900">Higher Secondary (12th)</p>
                              <p className="text-xs text-gray-600">Science Stream</p>
                              <p className="text-xs text-gray-500">School Name • 2016 - 2018</p>
                              <p className="text-xs text-gray-500">Percentage: 85%</p>
                            </div>
                            <div className="border-l-4 border-purple-500 pl-4">
                              <p className="text-sm font-medium text-gray-900">Secondary (10th)</p>
                              <p className="text-xs text-gray-600">General Education</p>
                              <p className="text-xs text-gray-500">School Name • 2015 - 2016</p>
                              <p className="text-xs text-gray-500">Percentage: 90%</p>
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 italic mt-4">
                            * Education details to be updated by employee
                          </p>
                        </div>
                      )}

                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Certifications & Trainings</h4>
                        <ul className="space-y-2">
                          <li className="text-sm text-gray-700">• AWS Certified Solutions Architect (2023)</li>
                          <li className="text-sm text-gray-700">• React Advanced Certification (2022)</li>
                          <li className="text-sm text-gray-700">• Professional Scrum Master I (2021)</li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {activeTab === 'employment' && (
                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Work Experience</h4>
                        <div className="space-y-4">
                          <div className="border-l-4 border-blue-600 pl-4 pb-4 border-b border-gray-200">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-semibold text-gray-900">Senior Software Engineer</p>
                                <p className="text-sm text-blue-600 font-medium">Current Company</p>
                                <p className="text-xs text-gray-500">Jan 2023 - Present • 2 years</p>
                              </div>
                              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">Current</span>
                            </div>
                            <ul className="mt-2 space-y-1">
                              <li className="text-xs text-gray-700">• Leading development of attendance management system</li>
                              <li className="text-xs text-gray-700">• Managing team of 5 developers</li>
                              <li className="text-xs text-gray-700">• Implementing ML-based face recognition</li>
                            </ul>
                          </div>

                          <div className="border-l-4 border-gray-400 pl-4 pb-4 border-b border-gray-200">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-semibold text-gray-900">Software Engineer</p>
                                <p className="text-sm text-gray-600 font-medium">Previous Company Ltd.</p>
                                <p className="text-xs text-gray-500">Jun 2021 - Dec 2022 • 1.5 years</p>
                              </div>
                            </div>
                            <ul className="mt-2 space-y-1">
                              <li className="text-xs text-gray-700">• Developed web applications using React and Node.js</li>
                              <li className="text-xs text-gray-700">• Collaborated with cross-functional teams</li>
                              <li className="text-xs text-gray-700">• Improved application performance by 40%</li>
                            </ul>
                          </div>

                          <div className="border-l-4 border-gray-300 pl-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-semibold text-gray-900">Intern - Full Stack Developer</p>
                                <p className="text-sm text-gray-600 font-medium">Startup Inc.</p>
                                <p className="text-xs text-gray-500">Jan 2021 - May 2021 • 5 months</p>
                              </div>
                            </div>
                            <ul className="mt-2 space-y-1">
                              <li className="text-xs text-gray-700">• Built RESTful APIs using Express.js</li>
                              <li className="text-xs text-gray-700">• Created responsive UI components</li>
                              <li className="text-xs text-gray-700">• Participated in agile development processes</li>
                            </ul>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 italic mt-4">
                          * Employment history to be updated by employee
                        </p>
                      </div>

                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Skills & Expertise</h4>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">JavaScript</span>
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">React</span>
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">Node.js</span>
                          <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">TypeScript</span>
                          <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">MongoDB</span>
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">AWS</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              Close
            </button>
            {currentStatus === 'INACTIVE' && (
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete this employee?')) {
                    onDelete(employee.id)
                    onClose()
                  }
                }}
              >
                Delete Employee
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Edit Employee Modal
function EditEmployeeModal({ employee, onClose, onUpdate }: { employee: Employee, onClose: () => void, onUpdate: () => void }) {
  const [formData, setFormData] = useState({
    fullName: employee.fullName,
    phone: employee.phone,
    address: employee.address || '',
    pincode: employee.pincode || '',
    loginTime: employee.loginTime || '',
    logoutTime: employee.logoutTime || '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const response = await axios.put(`/api/employees/${employee.id}`, formData)
      if (response.data.success) {
        toast.success('Employee updated successfully')
        onUpdate()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update employee')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div className="inline-block align-middle bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">Edit Employee</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Employee ID (Locked)</label>
                  <input
                    type="text"
                    disabled
                    value={employee.employeeId}
                    className="mt-1 block w-full bg-gray-100 border-gray-300 rounded-md shadow-sm sm:text-sm cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email (Locked)</label>
                  <input
                    type="text"
                    disabled
                    value={employee.email}
                    className="mt-1 block w-full bg-gray-100 border-gray-300 rounded-md shadow-sm sm:text-sm cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Joining Date (Locked)</label>
                  <input
                    type="text"
                    disabled
                    value={employee.joinDate ? new Date(employee.joinDate).toLocaleDateString() : 'N/A'}
                    className="mt-1 block w-full bg-gray-100 border-gray-300 rounded-md shadow-sm sm:text-sm cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Pincode</label>
                  <input
                    type="text"
                    required
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <input
                    type="text"
                    required
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Login Time</label>
                  <input
                    type="time"
                    value={formData.loginTime}
                    onChange={(e) => setFormData({ ...formData, loginTime: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Logout Time</label>
                  <input
                    type="time"
                    value={formData.logoutTime}
                    onChange={(e) => setFormData({ ...formData, logoutTime: e.target.value })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}


// Placeholder components for other tabs
function EmployeeTimings({ employees }: { employees: Employee[] }) {
  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Employee Timings</h3>
      <p className="text-gray-600">Employee timings interface will be implemented here.</p>
    </div>
  )
}

function CalendarManagement() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [holidays, setHolidays] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showWeekendModal, setShowWeekendModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<any>(null)
  const [deletingHolidayId, setDeletingHolidayId] = useState<string | null>(null)
  const [newHoliday, setNewHoliday] = useState({
    name: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    type: 'FESTIVAL'
  })
  const [holidayMode, setHolidayMode] = useState<'SINGLE' | 'RANGE'>('SINGLE')
  const [addHolidayTab, setAddHolidayTab] = useState<'CUSTOM' | 'GLOBAL'>('CUSTOM')
  const [weekendSelection, setWeekendSelection] = useState({
    saturday: true,
    sunday: true
  })

  useEffect(() => {
    fetchHolidays()
  }, [currentDate])

  const fetchHolidays = async () => {
    setIsLoading(true)
    try {
      const year = currentDate.getFullYear()
      const month = currentDate.getMonth() + 1
      const response = await axios.get(`http://localhost:8000/api/holidays/calendar/${year}/${month}`)
      if (response.data.success) {
        setHolidays(response.data.data.holidays)
      }
    } catch (error) {
      console.error('Fetch holidays error:', error)
      toast.error('Failed to fetch holidays')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddHoliday = async () => {
    setIsLoading(true)
    try {
      // If single day, ensure endDate is same as startDate
      const payload = {
        ...newHoliday,
        endDate: holidayMode === 'SINGLE' ? newHoliday.startDate : newHoliday.endDate
      }
      const response = await axios.post('http://localhost:8000/api/holidays', payload)
      if (response.data.success) {
        toast.success('Holiday added successfully')
        setShowAddModal(false)
        setNewHoliday({
          name: '',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          endDate: format(new Date(), 'yyyy-MM-dd'),
          type: 'FESTIVAL'
        })
        fetchHolidays()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add holiday')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSetWeekends = async () => {
    setIsLoading(true)
    try {
      const days = []
      if (weekendSelection.sunday) days.push(0)
      if (weekendSelection.saturday) days.push(6)

      const response = await axios.post('http://localhost:8000/api/holidays/bulk-weekends', {
        year: currentDate.getFullYear(),
        days
      })
      if (response.data.success) {
        toast.success(response.data.message)
        setShowAddModal(false)
        fetchHolidays()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to set weekends')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditHoliday = (holiday: any) => {
    setEditingHoliday(holiday)
    const start = new Date(holiday.startDate)
    const end = new Date(holiday.endDate)
    const isSingleDay = start.getTime() === end.getTime()
    setHolidayMode(isSingleDay ? 'SINGLE' : 'RANGE')
    setNewHoliday({
      name: holiday.name,
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd'),
      type: holiday.type
    })
    setShowEditModal(true)
  }

  const handleUpdateHoliday = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingHoliday) return
    setIsLoading(true)
    try {
      const payload = {
        ...newHoliday,
        endDate: holidayMode === 'SINGLE' ? newHoliday.startDate : newHoliday.endDate
      }
      const response = await axios.put(`http://localhost:8000/api/holidays/${editingHoliday.id}`, payload)
      if (response.data.success) {
        toast.success('Holiday updated successfully')
        setShowEditModal(false)
        setEditingHoliday(null)
        setNewHoliday({
          name: '',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          endDate: format(new Date(), 'yyyy-MM-dd'),
          type: 'FESTIVAL'
        })
        fetchHolidays()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update holiday')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteHoliday = async (id: string) => {
    console.log('Delete holiday clicked:', id)
    setDeletingHolidayId(id)
    setShowDeleteConfirm(true)
  }

  const confirmDelete = async () => {
    if (!deletingHolidayId) return

    setIsLoading(true)
    try {
      console.log('Sending delete request for:', deletingHolidayId)
      const response = await axios.delete(`http://localhost:8000/api/holidays/${deletingHolidayId}`)
      console.log('Delete response:', response.data)
      if (response.data.success) {
        toast.success('Holiday deleted successfully')
        setShowDeleteConfirm(false)
        setDeletingHolidayId(null)
        fetchHolidays()
      } else {
        toast.error(response.data.message || 'Failed to delete holiday')
      }
    } catch (error: any) {
      console.error('Delete holiday error:', error)
      toast.error(error.response?.data?.message || 'Failed to delete holiday')
    } finally {
      setIsLoading(false)
    }
  }

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(monthStart)
  const startDate = startOfWeek(monthStart)
  const endDate = endOfWeek(monthEnd)

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate
  })

  const isDateHoliday = (date: Date) => {
    return holidays.find(h => {
      const hStart = new Date(h.startDate)
      const hEnd = new Date(h.endDate)
      hStart.setHours(0, 0, 0, 0)
      hEnd.setHours(23, 59, 59, 999)
      return date >= hStart && date <= hEnd
    })
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white border border-gray-200 rounded-lg p-1 shadow-sm gap-1">
            <button
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              className="p-1.5 hover:bg-gray-100 rounded-md text-gray-500 hover:text-gray-900 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1 px-1 border-l border-r border-gray-200 mx-1">
              <select
                value={currentDate.getMonth()}
                onChange={(e) => setCurrentDate(setMonth(currentDate, parseInt(e.target.value)))}
                className="text-sm font-semibold text-gray-900 border-none focus:ring-0 cursor-pointer bg-transparent py-1 pl-2 pr-8 hover:bg-gray-50 rounded"
              >
                {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((month, idx) => (
                  <option key={month} value={idx}>{month}</option>
                ))}
              </select>

              <select
                value={currentDate.getFullYear()}
                onChange={(e) => setCurrentDate(setYear(currentDate, parseInt(e.target.value)))}
                className="text-sm font-semibold text-gray-900 border-none focus:ring-0 cursor-pointer bg-transparent py-1 pl-2 pr-8 hover:bg-gray-50 rounded"
              >
                {Array.from({ length: 11 }, (_, i) => 2020 + i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              className="p-1.5 hover:bg-gray-100 rounded-md text-gray-500 hover:text-gray-900 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <PlusIcon className="w-4 h-4 mr-2 text-white" />
            Add Holiday
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-lg overflow-hidden">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-gray-50 py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-widest">
            {day}
          </div>
        ))}
        {calendarDays.map((date, idx) => {
          const holiday = isDateHoliday(date)
          const isCurrentMonth = isSameMonth(date, monthStart)
          const isToday = isSameDay(date, new Date())

          return (
            <div
              key={idx}
              className={`group h-[70px] bg-white p-2 transition-colors ${!isCurrentMonth ? 'bg-gray-50/50 text-gray-300 opacity-60' : 'text-gray-900'
                }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm font-medium p-1 rounded-full w-7 h-7 flex items-center justify-center ${isToday ? 'bg-blue-600 text-white' : ''
                  }`}>
                  {format(date, 'd')}
                </span>
                {holiday && isCurrentMonth && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleEditHoliday(holiday)
                      }}
                      className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Edit Holiday"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteHoliday(holiday.id)
                      }}
                      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete Holiday"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              {holiday && (
                <div className={`text-[10px] p-1 rounded mb-1 truncate ${holiday.type === 'WEEKEND'
                  ? 'bg-gray-100 text-gray-600 border-l-2 border-gray-400'
                  : 'bg-red-50 text-red-700 border-l-2 border-red-500'
                  }`} title={holiday.name}>
                  {holiday.name}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex items-center justify-end gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-100 border-l-2 border-red-500"></div>
          <span className="text-gray-600">Festival/Public Holiday</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-gray-100 border-l-2 border-gray-400"></div>
          <span className="text-gray-600">Weekend</span>
        </div>
      </div>

      {/* Add Holiday Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" onClick={() => setShowAddModal(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Add Holiday</h3>

                  {/* Tab Navigation */}
                  <div className="flex border-b border-gray-200 mb-4">
                    <button
                      type="button"
                      onClick={() => setAddHolidayTab('CUSTOM')}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${addHolidayTab === 'CUSTOM'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                      Custom Holiday
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddHolidayTab('GLOBAL')}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${addHolidayTab === 'GLOBAL'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                      Global Standards
                    </button>
                  </div>

                  {/* Tab Content */}
                  {addHolidayTab === 'CUSTOM' ? (
                    <div className="space-y-4">
                      {/* Mode Toggle */}
                      <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-lg w-fit mb-4">
                        <button
                          type="button"
                          onClick={() => setHolidayMode('SINGLE')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${holidayMode === 'SINGLE'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                          Single Day
                        </button>
                        <button
                          type="button"
                          onClick={() => setHolidayMode('RANGE')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${holidayMode === 'RANGE'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                          Date Range
                        </button>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Holiday Name</label>
                        <input
                          type="text"
                          required
                          value={newHoliday.name}
                          onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                          placeholder="e.g., Pongal, Dasara, Summer Break"
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>
                      <div className={`grid ${holidayMode === 'RANGE' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                        <div>
                          <label className="block text-sm font-medium text-gray-700">
                            {holidayMode === 'RANGE' ? 'Start Date' : 'Date'}
                          </label>
                          <input
                            type="date"
                            required
                            value={newHoliday.startDate}
                            onChange={(e) => setNewHoliday({ ...newHoliday, startDate: e.target.value })}
                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          />
                        </div>
                        {holidayMode === 'RANGE' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700">End Date</label>
                            <input
                              type="date"
                              required
                              value={newHoliday.endDate}
                              onChange={(e) => setNewHoliday({ ...newHoliday, endDate: e.target.value })}
                              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            />
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Holiday Type</label>
                        <select
                          value={newHoliday.type}
                          onChange={(e) => setNewHoliday({ ...newHoliday, type: e.target.value })}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="FESTIVAL">Festival</option>
                          <option value="PUBLIC">Public Holiday</option>
                          <option value="SUMMARY">Summary/Break</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-600">Set default weekends for the year {currentDate.getFullYear()}</p>
                      <div className="space-y-3">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={weekendSelection.sunday}
                            onChange={(e) => setWeekendSelection({ ...weekendSelection, sunday: e.target.checked })}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="ml-3 text-sm font-medium text-gray-700">Every Sunday</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={weekendSelection.saturday}
                            onChange={(e) => setWeekendSelection({ ...weekendSelection, saturday: e.target.checked })}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="ml-3 text-sm font-medium text-gray-700">Every Saturday</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="button"
                    onClick={addHolidayTab === 'CUSTOM' ? handleAddHoliday : handleSetWeekends}
                    disabled={isLoading}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {isLoading ? 'Saving...' : addHolidayTab === 'CUSTOM' ? 'Add Holiday' : 'Set Weekends'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Holiday Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" onClick={() => setShowEditModal(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleUpdateHoliday}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Edit Holiday</h3>
                  <div className="space-y-4">
                    {/* Mode Toggle */}
                    <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-lg w-fit mb-4">
                      <button
                        type="button"
                        onClick={() => setHolidayMode('SINGLE')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${holidayMode === 'SINGLE'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                          }`}
                      >
                        Single Day
                      </button>
                      <button
                        type="button"
                        onClick={() => setHolidayMode('RANGE')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${holidayMode === 'RANGE'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                          }`}
                      >
                        Date Range
                      </button>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Holiday Name</label>
                      <input
                        type="text"
                        required
                        value={newHoliday.name}
                        onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                        placeholder="e.g., Pongal, Dasara, Summer Break"
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      />
                    </div>
                    <div className={`grid ${holidayMode === 'RANGE' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          {holidayMode === 'RANGE' ? 'Start Date' : 'Date'}
                        </label>
                        <input
                          type="date"
                          required
                          value={newHoliday.startDate}
                          onChange={(e) => setNewHoliday({ ...newHoliday, startDate: e.target.value })}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>
                      {holidayMode === 'RANGE' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700">End Date</label>
                          <input
                            type="date"
                            required
                            value={newHoliday.endDate}
                            onChange={(e) => setNewHoliday({ ...newHoliday, endDate: e.target.value })}
                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          />
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Holiday Type</label>
                      <select
                        value={newHoliday.type}
                        onChange={(e) => setNewHoliday({ ...newHoliday, type: e.target.value })}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      >
                        <option value="FESTIVAL">Festival</option>
                        <option value="PUBLIC">Public Holiday</option>
                        <option value="SUMMARY">Summary/Break</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {isLoading ? 'Updating...' : 'Update Holiday'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Weekend Modal */}
      {showWeekendModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" onClick={() => setShowWeekendModal(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Set Default Weekends</h3>
                <p className="text-sm text-gray-500 mb-6">
                  Select which days should be marked as weekend holidays for the entire year {currentDate.getFullYear()}.
                  This will override any existing weekend settings for this year.
                </p>
                <div className="space-y-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={weekendSelection.sunday}
                      onChange={(e) => setWeekendSelection({ ...weekendSelection, sunday: e.target.checked })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-3 text-sm font-medium text-gray-700">Every Sunday</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={weekendSelection.saturday}
                      onChange={(e) => setWeekendSelection({ ...weekendSelection, saturday: e.target.checked })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-3 text-sm font-medium text-gray-700">Every Saturday</span>
                  </label>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={handleSetWeekends}
                  disabled={isLoading}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {isLoading ? 'Setting...' : 'Set Weekends'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowWeekendModal(false)}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )
      }

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" onClick={() => setShowDeleteConfirm(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                    <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Delete Holiday</h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        Are you sure you want to delete this holiday? This action cannot be undone.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={isLoading}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {isLoading ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false)
                    setDeletingHolidayId(null)
                  }}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
