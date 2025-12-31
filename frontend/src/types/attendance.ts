export interface Attendance {
  id: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
  isLate: boolean;
  location?: string;
  faceMatched: boolean;
  employee?: {
    employeeId: string;
    fullName: string;
    email: string;
    phone: string;
  };
}

export interface MarkAttendanceRequest {
  faceData: string;
  location: string;
}

export interface AttendanceSummary {
  date: string;
  totalEmployees: number;
  PRESENT: number;
  ABSENT: number;
  LATE: number;
  LEAVE: number;
}
