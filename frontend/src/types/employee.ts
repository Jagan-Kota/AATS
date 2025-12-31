export interface Employee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  password?: string;
  phone: string;
  address: string;
  pincode: string;
  loginTime?: string;
  logoutTime?: string;
  joinDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  hasFaceData?: boolean;
  faceImage?: string;
  attendanceCount?: number;
}

export interface CreateEmployeeRequest {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  pincode: string;
  loginTime?: string;
  logoutTime?: string;
}

export interface UpdateEmployeeRequest {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  pincode?: string;
  loginTime?: string;
  logoutTime?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'PENDING';
}
