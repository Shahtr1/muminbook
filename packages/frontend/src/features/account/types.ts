export interface User {
  _id: string;
  email: string;
  firstname: string;
  lastname: string;
  roles: string[];
}

export interface Session {
  _id: string;
  userAgent?: string;
  createdAt: string;
  email: string;
  isCurrent: boolean;
}
