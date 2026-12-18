export type StudentStatus = 'active' | 'suspended' | 'graduated';

export interface Student {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender?: 'male' | 'female';
  department: string;
  programme: string;
  level: string;
  status: StudentStatus;
  admissionYear: number;
}