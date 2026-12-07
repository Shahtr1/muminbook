export interface ApiError extends Error {
  status?: number;
  errorCode?: string;
  errors?: { path: string; message: string }[];
}

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}
