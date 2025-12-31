'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Search, X, Download } from 'lucide-react'

export default function SuperAdminDashboard() {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const [organizations, setOrganizations] = useState<any[]>([])
  const [selectedOrg, setSelectedOrg] = useState<any>(null)
  const [showOrgInfo, setShowOrgInfo] = useState(false)
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [billingForm, setBillingForm] = useState({ billingAmount: '', nextBillingDate: '' })
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    location: '',
    pincode: '',
    organizationId: '',
    organizationType: ''
  })
  const [savingBilling, setSavingBilling] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [showBillingHistory, setShowBillingHistory] = useState(false)
  const [billingHistory, setBillingHistory] = useState<any[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    pincode: ''
  })
  const [employeeStats, setEmployeeStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0
  })
  const [loadingStats, setLoadingStats] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showGlobalStatsDropdown, setShowGlobalStatsDropdown] = useState(false)
  const [orgStatusFilter, setOrgStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING'>('ALL')
  const [sortField, setSortField] = useState<'tenantId' | 'nextBillingDate'>('tenantId')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [selectedBillingMonth, setSelectedBillingMonth] = useState<string | null>(null)
  const sortDropdownRef = useRef<HTMLDivElement>(null)
  const statsDropdownRef = useRef<HTMLDivElement>(null)

  const handleStatusUpdate = async (newStatus: string) => {
    if (!selectedOrg) return

    setIsUpdatingStatus(true)
    try {
      const response = await axios.put(
        `http://localhost:8000/api/organizations/${selectedOrg.id}/status`,
        { status: newStatus }
      )

      if (response.data.success) {
        toast.success(`Organization status updated to ${newStatus}`)

        // Update local state
        const updatedOrg = {
          ...selectedOrg,
          status: newStatus,
          deactivedAt: response.data.data.deactivedAt
        }
        setSelectedOrg(updatedOrg)
        fetchOrganizations()
        fetchGlobalStats()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update status')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleDeleteOrganization = async () => {
    console.log('handleDeleteOrganization called', { selectedOrg });
    if (!selectedOrg) return

    // Show confirmation modal instead of window.confirm
    setShowDeleteConfirm(true)
  }

  const confirmDelete = async () => {
    if (!selectedOrg) return

    setShowDeleteConfirm(false)
    console.log('Starting deletion for org ID:', selectedOrg.id);
    setIsDeleting(true)
    try {
      const response = await axios.delete(`http://localhost:8000/api/organizations/${selectedOrg.id}`)

      if (response.data.success) {
        toast.success('Organization deleted successfully')
        setShowOrgInfo(false)
        setSelectedOrg(null)
        fetchOrganizations()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete organization')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleBillingUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrg) return

    console.log('Starting billing update for org:', selectedOrg.id)
    console.log('Billing form data:', billingForm)

    setSavingBilling(true)
    try {
      // Ensure billing amount is properly formatted before sending
      const billingData = {
        ...billingForm,
        // Convert to number and ensure it's a valid number
        billingAmount: parseFloat(billingForm.billingAmount) || 0
      }

      const response = await axios.put(
        `http://localhost:8000/api/organizations/${selectedOrg.id}/billing`,
        billingData
      )

      console.log('Billing update response:', response.data)

      if (response.data.success) {
        toast.success('Billing information updated successfully')

        // Update the selected organization with new billing data
        const updatedOrg = {
          ...selectedOrg,
          billingAmount: response.data.data.billingAmount,
          nextBillingDate: response.data.data.nextBillingDate
        }
        setSelectedOrg(updatedOrg)

        // Refresh organizations list
        await fetchOrganizations()

        // Refresh billing history if currently shown
        if (showBillingHistory) {
          fetchBillingHistory()
        }

      } else {
        toast.error(response.data.message || 'Failed to update billing information')
      }
    } catch (error: any) {
      console.error('Billing update error:', error)
      toast.error(error.response?.data?.message || 'Failed to update billing information')
    } finally {
      setSavingBilling(false)
      console.log('Billing update process completed')
    }
  }

  const fetchBillingHistory = async () => {
    if (!selectedOrg) return
    setLoadingHistory(true)
    try {
      const response = await axios.get(`http://localhost:8000/api/organizations/${selectedOrg.id}/billing-history`)
      if (response.data.success) {
        setBillingHistory(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch billing history', error)
      toast.error('Failed to load billing history')
    } finally {
      setLoadingHistory(false)
    }
  }

  const fetchEmployeeStats = async () => {
    if (!selectedOrg) return
    setLoadingStats(true)
    try {
      const response = await axios.get(`http://localhost:8000/api/organizations/${selectedOrg.id}/stats`)
      if (response.data.success) {
        setEmployeeStats(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch employee stats', error)
    } finally {
      setLoadingStats(false)
    }
  }

  const handleDownloadInvoice = async (historyId: string, invoiceNumber: string) => {
    const loadingToast = toast.loading('Generating invoice PDF...')
    try {
      const response = await axios.get(
        `http://localhost:8000/api/organizations/billing-history/${historyId}/download`,
        { responseType: 'blob' }
      )

      const blob = new Blob([response.data], { type: 'application/pdf' })

      if (blob.size < 100) {
        throw new Error('Generated PDF is too small')
      }

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.style.display = 'none'
      link.href = url
      link.download = `Invoice-${invoiceNumber || historyId}.pdf`

      document.body.appendChild(link)

      // Use a more robust click trigger
      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
      })
      link.dispatchEvent(clickEvent)

      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link)
        }
        window.URL.revokeObjectURL(url)
      }, 30000)

      toast.success('Invoice download started', { id: loadingToast })
    } catch (error) {
      console.error('Failed to download invoice', error)
      toast.error('Failed to download invoice', { id: loadingToast })
    }
  }
  const handleDownloadAllInvoices = async () => {
    if (!selectedOrg) return
    const loadingToast = toast.loading('Generating billing history PDF...')
    try {
      const response = await axios.get(
        `http://localhost:8000/api/organizations/${selectedOrg.id}/billing-history/download-all`,
        { responseType: 'blob' }
      )

      const blob = new Blob([response.data], { type: 'application/pdf' })

      if (blob.size < 100) {
        throw new Error('Generated PDF is too small')
      }

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.style.display = 'none'
      link.href = url
      link.download = `BillingHistory-${selectedOrg.name.replace(/\s+/g, '_')}.pdf`

      document.body.appendChild(link)

      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
      })
      link.dispatchEvent(clickEvent)

      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link)
        }
        window.URL.revokeObjectURL(url)
      }, 30000)

      toast.success('Billing history download started', { id: loadingToast })
    } catch (error) {
      console.error('Failed to download all invoices', error)
      toast.error('Failed to download all invoices', { id: loadingToast })
    }
  }

  useEffect(() => {
    if (showBillingHistory && selectedOrg) {
      fetchBillingHistory()
    }
    if (showOrgInfo && selectedOrg) {
      fetchEmployeeStats()
    }
  }, [showBillingHistory, selectedOrg, showOrgInfo])

  const handleEditClick = () => {
    if (!selectedOrg) return
    setEditForm({
      name: selectedOrg.name || '',
      email: selectedOrg.email || '',
      phone: selectedOrg.phone || '',
      location: selectedOrg.location || '',
      pincode: selectedOrg.pincode || ''
    })
    setIsEditing(true)
  }

  const handleCancelClick = () => {
    setIsEditing(false)
    setEditForm({
      name: '',
      email: '',
      phone: '',
      location: '',
      pincode: ''
    })
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrg) return

    setIsSavingEdit(true)
    try {
      const response = await axios.put(`http://localhost:8000/api/organizations/${selectedOrg.id}`, editForm)

      if (response.data.success) {
        toast.success('Organization details updated successfully')

        const updatedOrg = {
          ...selectedOrg,
          ...editForm
        }
        setSelectedOrg(updatedOrg)
        setIsEditing(false)
        fetchOrganizations()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update organization details')
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleRegisterOrganization = async (e: React.FormEvent) => {
    e.preventDefault()

    const phoneStr = String(registerForm.phone).trim();
    if (phoneStr.length !== 10 || !/^\d{10}$/.test(phoneStr)) {
      toast.error('Phone number must be exactly 10 digits')
      return
    }

    if (registerForm.password.length < 6) {
      toast.error('Password must be at least 6 characters long')
      return
    }

    console.log('Submitting registration with data:', {
      ...registerForm,
      password: '***hidden***'
    })

    setRegistering(true)
    try {
      const response = await axios.post('http://localhost:8000/api/organizations', registerForm)
      if (response.data.success) {
        toast.success('Organization registered successfully')
        setRegisterForm({
          name: '',
          email: '',
          phone: '',
          password: '',
          location: '',
          pincode: '',
          organizationId: '',
          organizationType: ''
        })
        setShowRegisterForm(false)
        fetchOrganizations()
      }
    } catch (error: any) {
      console.error('Registration error:', error)
      console.error('Error response:', error.response?.data)
      const errorMessage = error.response?.data?.message || 'Failed to register organization'
      toast.error(errorMessage)
    } finally {
      setRegistering(false)
    }
  }

  const fetchOrganizations = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/organizations')
      if (response.data.success) {
        setOrganizations(response.data.data.organizations)
      }
    } catch (error) {
      toast.error('Failed to fetch organizations')
    }
  }

  useEffect(() => {
    if (isLoading) return

    if (!user || user.role !== 'SUPER_ADMIN') {
      router.push('/')
      return
    }
    fetchOrganizations()
  }, [user, isLoading, router])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.relative')) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false)
      }
    }

    if (showSortDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSortDropdown])

  // Close stats dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statsDropdownRef.current && !statsDropdownRef.current.contains(event.target as Node)) {
        setShowGlobalStatsDropdown(false)
      }
    }

    if (showGlobalStatsDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showGlobalStatsDropdown])


  // Get unique billing months from organizations
  const billingMonths = Array.from(new Set(
    organizations
      .filter(org => org.nextBillingDate && org.nextBillingDate !== 'Not set')
      .map(org => {
        const date = new Date(org.nextBillingDate)
        return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      })
  )).sort((a, b) => {
    const dateA = new Date(a)
    const dateB = new Date(b)
    return dateA.getTime() - dateB.getTime()
  })

  const filteredOrganizations = organizations
    .filter(org => {
      const query = searchQuery.toLowerCase()
      const matchesSearch = org.name?.toLowerCase().includes(query) ||
        org.tenantId?.toLowerCase().includes(query)

      const matchesStatus = orgStatusFilter === 'ALL' || org.status === orgStatusFilter

      const matchesBillingMonth = !selectedBillingMonth ||
        (org.nextBillingDate && org.nextBillingDate !== 'Not set' &&
          new Date(org.nextBillingDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === selectedBillingMonth)

      return matchesSearch && matchesStatus && matchesBillingMonth
    })
    .sort((a, b) => {
      let valA = a[sortField]
      let valB = b[sortField]

      if (sortField === 'nextBillingDate') {
        const getTime = (val: any) => {
          if (!val || val === 'Not set') return null
          const time = new Date(val).getTime()
          return isNaN(time) ? null : time
        }

        const timeA = getTime(valA)
        const timeB = getTime(valB)

        // Debug logging
        if (timeA !== null || timeB !== null) {
          console.log(`Comparing dates: A=${valA} (${timeA}), B=${valB} (${timeB}), order=${sortOrder}`)
        }

        // If both are invalid/null, consider them equal
        if (timeA === null && timeB === null) return 0
        // Nulls/Invalids always go to the bottom
        if (timeA === null) return 1
        if (timeB === null) return -1

        const result = sortOrder === 'asc' ? timeA - timeB : timeB - timeA
        console.log(`Sort result: ${result}`)
        return result
      } else {
        // String comparison for tenantId/ID
        valA = String(valA || '').toLowerCase()
        valB = String(valB || '').toLowerCase()

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1
        return 0
      }
    })

  const suggestions = organizations
    .filter(org =>
      searchQuery && (
        org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        org.tenantId.toLowerCase().includes(searchQuery.toLowerCase())
      )
    )
    .slice(0, 5)

  const [globalStats, setGlobalStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    pending: 0
  })

  const fetchGlobalStats = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/employees/global-stats')
      if (response.data.success) {
        setGlobalStats(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch global stats', error)
    }
  }

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      fetchGlobalStats()
    }
  }, [user])

  return (
    <div className='min-h-screen bg-gray-50 py-8'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='flex justify-between items-center mb-16'>
          <h1 className='text-3xl font-bold text-gray-900'>Super Admin Dashboard</h1>

          <div className='flex items-center space-x-4'>
            {/* Search Bar */}
            <div className='relative'>
              <div className='flex items-center bg-white border border-gray-300 rounded-md shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent overflow-hidden'>
                <input
                  type='text'
                  placeholder='Search org name or id...'
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setShowSuggestions(true)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  className='block w-64 text-sm border-none focus:ring-0 outline-none px-3 py-2'
                />
                <div className='flex items-center'>
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className='px-2'>
                      <X className='h-4 w-4 text-gray-400 hover:text-gray-600' />
                    </button>
                  )}
                  <div className='bg-green-600 p-2 flex items-center justify-center text-white'>
                    <Search className='h-5 w-5' />
                  </div>
                </div>
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className='absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm'>
                  {suggestions.map((org) => (
                    <div
                      key={org.id}
                      className='cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-blue-50'
                      onClick={() => {
                        setSearchQuery(org.name)
                        setShowSuggestions(false)
                        setSelectedOrg(org)
                        setShowOrgInfo(true)
                      }}
                    >
                      <div className='flex flex-col'>
                        <span className='font-medium text-gray-900'>{org.name}</span>
                        <span className='text-xs text-gray-500'>{org.tenantId}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className='relative'>
              <button
                onClick={() => setShowRegisterForm(true)}
                className='bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium'
              >
                Register Organization
              </button>

              {/* Stats and Sort Controls - Positioned Absolutely */}
              <div className="absolute top-full left-0 mt-2 z-10 w-full">
                <div className="relative" ref={statsDropdownRef}>
                  <button
                    onClick={() => setShowGlobalStatsDropdown(!showGlobalStatsDropdown)}
                    className="w-full px-4 py-2 border border-blue-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 whitespace-nowrap"
                  >
                    {orgStatusFilter === 'ALL' ? `Total Organizations: ${organizations.length}` :
                      orgStatusFilter === 'ACTIVE' ? `Active: ${organizations.filter(o => o.status === 'ACTIVE').length}` :
                        orgStatusFilter === 'INACTIVE' ? `Inactive: ${organizations.filter(o => o.status === 'INACTIVE').length}` :
                          `Pending: ${organizations.filter(o => o.status === 'PENDING').length}`}
                  </button>

                  {showGlobalStatsDropdown && (
                    <div className="absolute left-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                      <div className="py-1" role="menu">
                        <div className="px-4 py-3 border-b border-gray-200">
                          <p className="text-sm font-semibold text-gray-900">Employee Breakdown</p>
                        </div>
                        <button
                          onClick={() => {
                            setOrgStatusFilter('ALL')
                            setShowGlobalStatsDropdown(false)
                            toast.success(`Showing all organizations (${organizations.length})`, {
                              style: {
                                background: '#fff',
                                color: '#374151',
                              },
                            })
                          }}
                          className={`w-full px-4 py-2 hover:bg-gray-50 transition-colors ${orgStatusFilter === 'ALL' ? 'bg-blue-50' : ''}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-700">Total</span>
                            <span className="text-sm font-semibold text-gray-900">{globalStats.total}</span>
                          </div>
                        </button>
                        <button
                          onClick={() => {
                            setOrgStatusFilter('ACTIVE')
                            setShowGlobalStatsDropdown(false)
                            toast.success(`Showing active organizations (${organizations.filter(o => o.status === 'ACTIVE').length})`, {
                              icon: '✅',
                              style: {
                                background: '#10B981',
                                color: '#fff',
                              },
                            })
                          }}
                          className={`w-full px-4 py-2 hover:bg-green-50 transition-colors ${orgStatusFilter === 'ACTIVE' ? 'bg-green-50' : ''}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-green-700">Active</span>
                            <span className="text-sm font-semibold text-green-600">{globalStats.active}</span>
                          </div>
                        </button>
                        <button
                          onClick={() => {
                            setOrgStatusFilter('INACTIVE')
                            setShowGlobalStatsDropdown(false)
                            toast(`Showing inactive organizations (${organizations.filter(o => o.status === 'INACTIVE').length})`, {
                              icon: '⚠️',
                              style: {
                                background: '#EF4444',
                                color: '#fff',
                              },
                            })
                          }}
                          className={`w-full px-4 py-2 hover:bg-red-50 transition-colors ${orgStatusFilter === 'INACTIVE' ? 'bg-red-50' : ''}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-red-700">Inactive</span>
                            <span className="text-sm font-semibold text-red-600">{globalStats.inactive}</span>
                          </div>
                        </button>
                        <button
                          onClick={() => {
                            setOrgStatusFilter('PENDING')
                            setShowGlobalStatsDropdown(false)
                            toast(`Showing pending organizations (${organizations.filter(o => o.status === 'PENDING').length})`, {
                              icon: '⏳',
                              style: {
                                background: '#F59E0B',
                                color: '#fff',
                              },
                            })
                          }}
                          className={`w-full px-4 py-2 hover:bg-yellow-50 transition-colors ${orgStatusFilter === 'PENDING' ? 'bg-yellow-50' : ''}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-yellow-700">Pending</span>
                            <span className="text-sm font-semibold text-yellow-600">{globalStats.pending}</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="relative">
              <button
                onClick={logout}
                className='px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md'
              >
                Logout
              </button>

              {/* Sort Dropdown - Positioned exactly under Logout */}
              <div className="absolute top-full right-0 mt-2 z-10 w-full">
                <div className="relative" ref={sortDropdownRef}>
                  <button
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                    className="w-full px-4 py-2 border border-blue-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 whitespace-nowrap"
                  >
                    Sort By
                  </button>

                  {showSortDropdown && (
                    <div className="absolute top-full right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                      <div className="py-1" role="menu">
                        <div className="px-4 py-2 border-b border-gray-100">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Organization ID</p>
                        </div>
                        <button
                          onClick={() => {
                            setSortField('tenantId')
                            setSortOrder('asc')
                            setShowSortDropdown(false)
                            toast.success('Sorting by ID (Ascending)')
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${sortField === 'tenantId' && sortOrder === 'asc' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'}`}
                        >
                          ID (Ascending)
                        </button>
                        <button
                          onClick={() => {
                            setSortField('tenantId')
                            setSortOrder('desc')
                            setShowSortDropdown(false)
                            toast.success('Sorting by ID (Descending)')
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${sortField === 'tenantId' && sortOrder === 'desc' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'}`}
                        >
                          ID (Descending)
                        </button>

                        <div className="px-4 py-2 border-t border-b border-gray-100 mt-1">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Filter by Billing Month</p>
                        </div>
                        <div className="px-4 py-3 space-y-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Month</label>
                            <select
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                              value={selectedBillingMonth ? selectedBillingMonth.split(' ')[0] : ''}
                              onChange={(e) => {
                                const month = e.target.value
                                const year = selectedBillingMonth?.split(' ')[1] || new Date().getFullYear().toString()
                                if (month && year) {
                                  setSelectedBillingMonth(`${month} ${year}`)
                                } else {
                                  setSelectedBillingMonth(null)
                                }
                              }}
                            >
                              <option value="">Select Month</option>
                              <option value="January">January</option>
                              <option value="February">February</option>
                              <option value="March">March</option>
                              <option value="April">April</option>
                              <option value="May">May</option>
                              <option value="June">June</option>
                              <option value="July">July</option>
                              <option value="August">August</option>
                              <option value="September">September</option>
                              <option value="October">October</option>
                              <option value="November">November</option>
                              <option value="December">December</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Year</label>
                            <input
                              type="number"
                              placeholder="2026"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                              value={selectedBillingMonth ? selectedBillingMonth.split(' ')[1] : ''}
                              onChange={(e) => {
                                const year = e.target.value
                                const month = selectedBillingMonth?.split(' ')[0] || ''
                                if (month && year) {
                                  setSelectedBillingMonth(`${month} ${year}`)
                                } else {
                                  setSelectedBillingMonth(null)
                                }
                              }}
                              min="2020"
                              max="2099"
                            />
                          </div>
                          <button
                            onClick={() => {
                              if (selectedBillingMonth) {
                                setShowSortDropdown(false)
                                toast.success(`Filtering: ${selectedBillingMonth}`)
                              }
                            }}
                            className="w-full px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                          >
                            Apply Filter
                          </button>
                          <button
                            onClick={() => {
                              setSelectedBillingMonth(null)
                              setShowSortDropdown(false)
                              toast.success('Filter cleared')
                            }}
                            className="w-full px-3 py-2 bg-gray-200 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-300"
                          >
                            Clear Filter
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>


        <div className='bg-white shadow rounded-lg'>
          <div className='px-4 py-5 sm:p-6'>
            <table className='min-w-full divide-y divide-gray-200'>
              <thead>
                <tr>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Organization ID</th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Organization</th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Status</th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Next Billing Date</th>
                  <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>Info</th>
                </tr>
              </thead>
              <tbody className='bg-white divide-y divide-gray-200'>
                {filteredOrganizations.map((org) => (
                  <tr key={org.id}>
                    <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>{org.tenantId}</td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900'>{org.name}</td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${org.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                        org.status === 'INACTIVE' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                        {org.status}
                      </span>
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>
                      {org.nextBillingDate ? new Date(org.nextBillingDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Not set'}
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                      <button
                        onClick={() => {
                          setSelectedOrg(org)
                          setShowOrgInfo(true)
                          setBillingForm({
                            billingAmount: org.billingAmount?.toString() || '',
                            nextBillingDate: org.nextBillingDate ? new Date(org.nextBillingDate).toISOString().split('T')[0] : ''
                          })
                          // Reset stats when opening new org
                          setEmployeeStats({
                            totalEmployees: 0,
                            activeEmployees: 0,
                            inactiveEmployees: 0
                          })
                        }}
                        className='bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm'
                      >
                        Info
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {showOrgInfo && selectedOrg && (
          <div className='fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50'>
            <div className='relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-2/3 shadow-lg rounded-md bg-white max-h-screen overflow-y-auto'>
              <div className='flex justify-between items-center mb-6'>
                <h3 className='text-xl font-medium text-gray-900'>Organization Details</h3>
                <button
                  onClick={() => setShowOrgInfo(false)}
                  className='text-gray-400 hover:text-gray-600 text-2xl'
                >
                  ×
                </button>
              </div>

              {/* Employee Statistics */}
              <div className='bg-blue-50 rounded-lg p-4 mb-6'>
                <div className='flex justify-between items-center mb-3'>
                  <h4 className='text-lg font-semibold text-gray-800'>Employee Statistics</h4>
                  <button
                    onClick={fetchEmployeeStats}
                    className='text-blue-600 hover:text-blue-800 text-sm font-medium'
                  >
                    Refresh
                  </button>
                </div>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                  <div className='bg-white p-3 rounded-md shadow-sm border border-blue-100'>
                    <p className='text-sm font-medium text-gray-500'>Total Employees</p>
                    <p className='text-2xl font-bold text-gray-900'>
                      {loadingStats ? '...' : employeeStats.totalEmployees}
                    </p>
                  </div>
                  <div className='bg-white p-3 rounded-md shadow-sm border border-green-100'>
                    <p className='text-sm font-medium text-gray-500'>Active</p>
                    <p className='text-2xl font-bold text-green-600'>
                      {loadingStats ? '...' : employeeStats.activeEmployees}
                    </p>
                  </div>
                  <div className='bg-white p-3 rounded-md shadow-sm border border-red-100'>
                    <p className='text-sm font-medium text-gray-500'>Inactive</p>
                    <p className='text-2xl font-bold text-red-600'>
                      {loadingStats ? '...' : employeeStats.inactiveEmployees}
                    </p>
                  </div>
                </div>
              </div>

              {/* Basic Information */}
              <div className='bg-gray-50 rounded-lg p-4 mb-6'>
                <div className='flex justify-between items-center mb-3'>
                  <h4 className='text-lg font-semibold text-gray-800'>Basic Information</h4>
                  {!isEditing ? (
                    <button
                      onClick={handleEditClick}
                      className='text-blue-600 hover:text-blue-800 text-sm font-medium'
                    >
                      Edit
                    </button>
                  ) : (
                    <div className='flex space-x-2'>
                      <button
                        onClick={handleCancelClick}
                        disabled={isSavingEdit}
                        className='text-gray-500 hover:text-gray-700 text-sm font-medium disabled:opacity-50'
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleEditSubmit}
                        disabled={isSavingEdit}
                        className='text-green-600 hover:text-green-800 text-sm font-medium disabled:opacity-50'
                      >
                        {isSavingEdit ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  )}
                </div>
                <div className='grid grid-cols-2 md:grid-cols-3 gap-4'>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Organization Name</p>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="text-sm font-semibold text-gray-900 border rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <p className='text-sm text-gray-900 font-semibold'>{selectedOrg.name}</p>
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Organization ID</p>
                    <p className='text-sm text-gray-900 font-semibold'>{selectedOrg.tenantId || 'N/A'}</p>
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500 mb-1'>Status</p>
                    <div className='flex items-center space-x-2'>
                      <div className="relative">
                        <select
                          value={selectedOrg.status}
                          onChange={(e) => handleStatusUpdate(e.target.value)}
                          disabled={isUpdatingStatus}
                          className={`appearance-none cursor-pointer text-xs font-bold rounded-full pl-3 pr-8 py-1.5 border-0 ring-1 ring-inset focus:ring-2 focus:ring-inset focus:ring-blue-600 focus:outline-none transition-shadow ${selectedOrg.status === 'ACTIVE' ? 'bg-green-50 text-green-700 ring-green-600/20' :
                            selectedOrg.status === 'INACTIVE' ? 'bg-red-50 text-red-700 ring-red-600/20' :
                              'bg-yellow-50 text-yellow-800 ring-yellow-600/20'
                            }`}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                          <option value="PENDING">PENDING</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2">
                          <svg className={`h-4 w-4 ${selectedOrg.status === 'ACTIVE' ? 'text-green-600' :
                            selectedOrg.status === 'INACTIVE' ? 'text-red-600' :
                              'text-yellow-600'
                            }`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      {isUpdatingStatus && <span className="text-xs text-gray-400">Updating...</span>}
                    </div>
                  </div>
                  {/* Delete Option - Only for INACTIVE organizations */}
                  {selectedOrg.status === 'INACTIVE' && (
                    <div className="col-span-2 md:col-span-3 mt-2 border-t pt-3">
                      <div className="flex justify-between items-center bg-red-50 p-3 rounded-md border border-red-100">
                        <div>
                          <h5 className="text-sm font-medium text-red-800">Danger Zone</h5>
                          <p className="text-xs text-red-600">Delete this organization and all related data.</p>
                        </div>
                        <button
                          onClick={handleDeleteOrganization}
                          disabled={isDeleting}
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          {isDeleting ? 'Deleting...' : 'Delete Organization'}
                        </button>
                      </div>
                    </div>
                  )}
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Email</p>
                    {isEditing ? (
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        className="text-sm text-gray-900 border rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <p className='text-sm text-gray-900'>{selectedOrg.email}</p>
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Phone</p>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="text-sm text-gray-900 border rounded px-2 py-1 w-full"
                        pattern="[0-9]{10}"
                        maxLength={10}
                      />
                    ) : (
                      <p className='text-sm text-gray-900'>{selectedOrg.phone}</p>
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Location</p>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        className="text-sm text-gray-900 border rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <p className='text-sm text-gray-900'>{selectedOrg.location}</p>
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Pincode</p>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.pincode}
                        onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                        className="text-sm text-gray-900 border rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <p className='text-sm text-gray-900'>{selectedOrg.pincode}</p>
                    )}
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Registration Date</p>
                    <p className='text-sm text-gray-900'>{new Date(selectedOrg.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>



              {/* Billing Information */}
              <div className='bg-green-50 rounded-lg p-4 mb-6'>
                <div className='flex justify-between items-center mb-3'>
                  <h4 className='text-lg font-semibold text-gray-800'>Billing Information</h4>
                  <button
                    onClick={() => setShowBillingHistory(!showBillingHistory)}
                    className='text-green-600 hover:text-green-800 text-sm font-medium'
                  >
                    {showBillingHistory ? 'Hide History' : 'Bill History'}
                  </button>
                </div>
                <div className='grid grid-cols-2 md:grid-cols-3 gap-4'>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Current Billing Amount</p>
                    <p className='text-sm text-gray-900 font-semibold'>₹{selectedOrg.billingAmount || '0.00'}</p>
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Next Billing Date</p>
                    <p className='text-sm text-gray-900'>
                      {selectedOrg.nextBillingDate ? new Date(selectedOrg.nextBillingDate).toLocaleDateString() : 'Not set'}
                    </p>
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-500'>Deactivated Date</p>
                    <p className='text-sm text-gray-900'>
                      {selectedOrg.deactivedAt ? new Date(selectedOrg.deactivedAt).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Billing History */}
              {showBillingHistory && (
                <div className='bg-purple-50 rounded-lg p-4 mb-6'>
                  <div className='flex justify-between items-center mb-3'>
                    <h4 className='text-lg font-semibold text-gray-800'>Billing History</h4>
                    {billingHistory.length > 0 && (
                      <button
                        onClick={handleDownloadAllInvoices}
                        className='flex items-center space-x-1 text-purple-600 hover:text-purple-800 text-sm font-medium'
                        title='Download All as PDF'
                      >
                        <Download className='h-4 w-4' />
                        <span>Download All</span>
                      </button>
                    )}
                  </div>
                  <div className='overflow-x-auto'>
                    <table className='min-w-full divide-y divide-purple-200'>
                      <thead>
                        <tr>
                          <th className='px-4 py-2 text-left text-xs font-medium text-purple-800 uppercase'>Date</th>
                          <th className='px-4 py-2 text-left text-xs font-medium text-purple-800 uppercase'>Amount</th>
                          <th className='px-4 py-2 text-left text-xs font-medium text-purple-800 uppercase'>Status</th>
                          <th className='px-4 py-2 text-left text-xs font-medium text-purple-800 uppercase'>Invoice</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-purple-200'>
                        {loadingHistory ? (
                          <tr>
                            <td colSpan={4} className='px-4 py-4 text-sm text-center text-purple-600'>
                              Loading history...
                            </td>
                          </tr>
                        ) : billingHistory.length > 0 ? (
                          billingHistory.map((history) => (
                            <tr key={history.id}>
                              <td className='px-4 py-2 text-sm text-gray-900'>
                                {new Date(history.billingDate).toLocaleDateString()}
                              </td>
                              <td className='px-4 py-2 text-sm font-medium text-gray-900'>
                                ₹{history.amount}
                              </td>
                              <td className='px-4 py-2 text-sm text-gray-900'>
                                <span className='bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full'>
                                  {history.status}
                                </span>
                              </td>
                              <td className='px-4 py-2 text-sm text-gray-500'>
                                <div className='flex items-center space-x-2'>
                                  <span>{history.invoiceNumber || '-'}</span>
                                  <button
                                    onClick={() => handleDownloadInvoice(history.id, history.invoiceNumber)}
                                    className='text-blue-600 hover:text-blue-800'
                                    title='Download PDF'
                                  >
                                    <Download className='h-4 w-4' />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className='px-4 py-4 text-sm text-center text-purple-600'>
                              No billing history available
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Update Billing Form */}
              <div className='border-t pt-4'>
                <h4 className='text-lg font-semibold text-gray-800 mb-3'>Update Billing</h4>
                <form onSubmit={handleBillingUpdate} className='space-y-4'>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <label className='block text-sm font-medium text-gray-700 mb-1'>
                        Billing Amount
                      </label>
                      <div className='relative rounded-md shadow-sm'>
                        <div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
                          <span className='text-gray-500 sm:text-sm'>₹</span>
                        </div>
                        <input
                          type='number'
                          step='0.01'
                          min='0'
                          value={billingForm.billingAmount}
                          onChange={(e) => {
                            const value = e.target.value;
                            // Remove any non-numeric characters except decimal point
                            const numericValue = value.replace(/[^0-9.]/g, '');
                            setBillingForm({ ...billingForm, billingAmount: numericValue });
                          }}
                          className='block w-full pl-7 pr-12 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                          placeholder='0.00'
                        />
                      </div>
                    </div>
                    <div>
                      <label className='block text-sm font-medium text-gray-700 mb-1'>
                        Next Billing Date
                      </label>
                      <input
                        type='date'
                        value={billingForm.nextBillingDate}
                        onChange={(e) => setBillingForm({ ...billingForm, nextBillingDate: e.target.value })}
                        className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                      />
                    </div>
                  </div>
                  <div className='flex justify-end space-x-3'>
                    <button
                      type='button'
                      onClick={() => setShowOrgInfo(false)}
                      className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md'
                    >
                      Close
                    </button>
                    <button
                      type='submit'
                      disabled={savingBilling}
                      className='px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50'
                    >
                      {savingBilling ? 'Updating...' : 'Update Bill'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className='fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50'>
            <div className='relative top-1/2 -translate-y-1/2 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white'>
              <div className='mt-3 text-center'>
                <div className='mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100'>
                  <svg className='h-6 w-6 text-red-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' />
                  </svg>
                </div>
                <h3 className='text-lg leading-6 font-medium text-gray-900 mt-5'>Delete Organization</h3>
                <div className='mt-2 px-7 py-3'>
                  <p className='text-sm text-gray-500'>
                    Are you sure you want to delete <strong>{selectedOrg?.name}</strong>?
                    This action cannot be undone and will delete all associated data including employees, attendance records, and billing history.
                  </p>
                </div>
                <div className='items-center px-4 py-3'>
                  <button
                    onClick={confirmDelete}
                    disabled={isDeleting}
                    className='px-4 py-2 bg-red-600 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 mb-2'
                  >
                    {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className='px-4 py-2 bg-gray-200 text-gray-900 text-base font-medium rounded-md w-full shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50'
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {showRegisterForm && (
          <div className='fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50'>
            <div className='relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white'>
              <div className='flex justify-between items-center mb-4'>
                <h3 className='text-lg font-medium text-gray-900'>Register New Organization</h3>
                <button
                  onClick={() => setShowRegisterForm(false)}
                  className='text-gray-400 hover:text-gray-600'
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleRegisterOrganization} className='space-y-4'>
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Organization ID
                    </label>
                    <input
                      type='text'
                      value={registerForm.organizationId}
                      onChange={(e) => setRegisterForm({ ...registerForm, organizationId: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter organization ID'
                      required
                    />
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Organization Name
                    </label>
                    <input
                      type='text'
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter organization name'
                      required
                    />
                  </div>
                </div>
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Email
                    </label>
                    <input
                      type='email'
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter organization email'
                      required
                    />
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Phone
                    </label>
                    <input
                      type='tel'
                      value={registerForm.phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 10)
                        setRegisterForm({ ...registerForm, phone: value })
                      }}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter 10-digit phone number'
                      maxLength={10}
                      pattern='[0-9]{10}'
                      required
                    />
                  </div>
                </div>
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Password
                    </label>
                    <input
                      type='password'
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter password (min 6 characters)'
                      minLength={6}
                      required
                    />
                    {registerForm.password.length > 0 && registerForm.password.length < 7 && (
                      <p className='text-red-500 text-sm mt-1'>Weak: add more than 6 characters</p>
                    )}
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Location
                    </label>
                    <input
                      type='text'
                      value={registerForm.location}
                      onChange={(e) => setRegisterForm({ ...registerForm, location: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter location'
                      required
                    />
                  </div>
                </div>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Pincode
                    </label>
                    <input
                      type='text'
                      value={registerForm.pincode}
                      onChange={(e) => setRegisterForm({ ...registerForm, pincode: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter pincode'
                      required
                    />
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>
                      Organization Type
                    </label>
                    <input
                      type='text'
                      value={registerForm.organizationType}
                      onChange={(e) => setRegisterForm({ ...registerForm, organizationType: e.target.value })}
                      className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500'
                      placeholder='Enter organization type'
                      required
                    />
                  </div>
                </div>
                <div className='flex justify-end space-x-3'>
                  <button
                    type='button'
                    onClick={() => setShowRegisterForm(false)}
                    className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md'
                  >
                    Cancel
                  </button>
                  <button
                    type='submit'
                    disabled={registering}
                    className='px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50'
                  >
                    {registering ? 'Registering...' : 'Register Organization'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div >
  )
}
