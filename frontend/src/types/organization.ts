export interface Organization {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  pincode: string;
  tenantId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  billingAmount?: number;
  nextBillingDate?: string;
  createdAt: string;
  deactivedAt?: string;
  employeeCount?: number;
  userCount?: number;
}

export interface CreateOrganizationRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  location: string;
  pincode: string;
}

export interface UpdateOrganizationStatusRequest {
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
}
