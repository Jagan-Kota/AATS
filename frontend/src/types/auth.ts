export type Role = 'SUPER_ADMIN' | 'EMPLOYER' | 'EMPLOYEE';

export interface User {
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

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}
