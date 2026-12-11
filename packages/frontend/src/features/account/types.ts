export interface User {
  _id: string;
  email: string;
  firstname: string;
  lastname: string;
  roles: string[];
  dateOfBirth?: string;
  gender?: 'male' | 'female';
  verified?: boolean;
}

export interface Session {
  _id: string;
  userAgent?: string;
  createdAt: string;
  email: string;
  isCurrent: boolean;
}
