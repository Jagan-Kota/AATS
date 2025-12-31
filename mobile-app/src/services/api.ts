import axios, { AxiosInstance } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NetInfo } from '@react-native-community/netinfo';
import { storeOfflineData, getOfflineData } from './database';

export type Role = 'SUPER_ADMIN' | 'EMPLOYER' | 'EMPLOYEE';

interface User {
  id: string;
  email: string;
  role: Role;
  organization?: {
    id: string;
    name: string;
    tenantId: string;
    status: string;
  };
}

interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

class ApiService {
  private api: AxiosInstance;
  private baseURL: string = 'http://localhost:3000/api';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem('userToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Token expired, clear storage and redirect to login
          await AsyncStorage.multiRemove(['userToken', 'userRole', 'userData']);
          // You might want to navigate to login screen here
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication
  async login(email: string, password: string, role: Role): Promise<AuthResponse> {
    try {
      const response = await this.api.post('/auth/login', { email, password, role });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async logout(): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/auth/logout');
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getProfile(): Promise<ApiResponse<User>> {
    try {
      const response = await this.api.get('/auth/profile');
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Organizations (Super Admin)
  async registerOrganization(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    location: string;
    pincode: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/organizations', data);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getOrganizations(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/organizations', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async updateOrganizationStatus(id: string, status: string): Promise<ApiResponse> {
    try {
      const response = await this.api.put(`/organizations/${id}/status`, { status });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Employees
  async registerEmployee(data: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    address: string;
    pincode: string;
    loginTime?: string;
    logoutTime?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/employees', data);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getEmployees(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/employees', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async updateEmployee(id: string, data: any): Promise<ApiResponse> {
    try {
      const response = await this.api.put(`/employees/${id}`, data);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async updateEmployeeFace(id: string, faceData: string): Promise<ApiResponse> {
    try {
      const response = await this.api.put(`/employees/${id}/face`, { faceData });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Attendance
  async markAttendance(
    faceData: string,
    metadata: {
      timestamp: string;
      location: string;
    }
  ): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/attendance/check-in', {
        faceData,
        location: metadata.location,
      });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async checkoutAttendance(location: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/attendance/check-out', { location });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getMyAttendance(params?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/attendance/my-attendance', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getAttendance(params?: {
    page?: number;
    limit?: number;
    date?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/attendance', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Leaves
  async applyLeave(data: {
    date: string;
    reason: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/leaves', data);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getMyLeaves(params?: {
    page?: number;
    limit?: number;
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/leaves/my-leaves', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getLeaves(params?: {
    page?: number;
    limit?: number;
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/leaves', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Holidays
  async getHolidays(params?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/holidays', { params });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getHolidayCalendar(year: number, month: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/holidays/calendar/${year}/${month}`);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Reports
  async generateDailyReport(date: string, sendEmail?: boolean): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/reports/daily', { date, sendEmail });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async generateMonthlyReport(
    month: number,
    year: number,
    sendEmail?: boolean
  ): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/reports/monthly', { month, year, sendEmail });
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  // Utility methods
  private handleError(error: any): Error {
    if (error.response) {
      const message = error.response.data?.message || 'Server error';
      return new Error(message);
    } else if (error.request) {
      return new Error('Network error. Please check your connection.');
    } else {
      return new Error(error.message || 'An unexpected error occurred');
    }
  }

  async isOnline(): Promise<boolean> {
    try {
      const state = await NetInfo.fetch();
      return state.isConnected ?? false;
    } catch (error) {
      return false;
    }
  }
}

// Face detection utilities
export const detectFace = async (imageBase64: string): Promise<ApiResponse> => {
  try {
    // This would integrate with TensorFlow Lite
    // For now, return a mock response
    return {
      success: true,
      message: 'Face detected successfully',
      data: {
        faceDetected: true,
        confidence: 0.95,
      }
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Face detection failed'
    };
  }
};

// Offline data handling
export const storeOfflineAttendance = async (data: {
  imageBase64: string;
  timestamp: string;
  location: string;
  type: 'check-in' | 'check-out';
}): Promise<void> => {
  await storeOfflineData('attendance', {
    ...data,
    synced: false,
    createdAt: new Date().toISOString(),
  });
};

export const syncOfflineData = async (): Promise<void> => {
  try {
    const offlineData = await getOfflineData('attendance');
    const unsyncedData = offlineData.filter((item: any) => !item.synced);

    for (const item of unsyncedData) {
      try {
        const apiService = new ApiService();
        await apiService.markAttendance(item.imageBase64, {
          timestamp: item.timestamp,
          location: item.location,
        });

        // Mark as synced
        await storeOfflineData('attendance', {
          ...item,
          synced: true,
          syncedAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error('Failed to sync attendance:', error);
      }
    }
  } catch (error) {
    console.error('Error syncing offline data:', error);
  }
};

export const isOnline = async (): Promise<boolean> => {
  const apiService = new ApiService();
  return await apiService.isOnline();
};

// Export singleton instance
export const apiService = new ApiService();

// Export individual functions for backward compatibility
export const {
  login,
  logout,
  getProfile,
  registerOrganization,
  getOrganizations,
  updateOrganizationStatus,
  registerEmployee,
  getEmployees,
  updateEmployee,
  updateEmployeeFace,
  markAttendance,
  checkoutAttendance,
  getMyAttendance,
  getAttendance,
  applyLeave,
  getMyLeaves,
  getLeaves,
  getHolidays,
  getHolidayCalendar,
  generateDailyReport,
  generateMonthlyReport,
} = apiService;
