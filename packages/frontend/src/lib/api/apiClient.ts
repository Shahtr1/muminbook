import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { apiOptions } from './client/apiTransport';
import { createCsrfProtection } from './client/csrfProtection';
import { createSessionRecovery } from './client/sessionRecovery';

const refreshClient = axios.create(apiOptions);
const API = axios.create(apiOptions);
const csrfClient = axios.create(apiOptions);
const backgroundClient = axios.create({
  baseURL: apiOptions.baseURL,
  withCredentials: true,
  timeout: 5000,
});

const csrf = createCsrfProtection(csrfClient, backgroundClient);
const session = createSessionRecovery(refreshClient, csrf.clearToken);

for (const client of [API, refreshClient]) {
  client.interceptors.request.use(csrf.addCsrfToken);
  client.interceptors.response.use(undefined, csrf.retryAfterCsrfFailure);
}

refreshClient.interceptors.response.use((response) => response.data);

API.interceptors.response.use(
  (response) => response.data,
  session.handleResponseError
);

export const endNativeSession = session.endNativeSession;
export const postInBackground = csrf.postInBackground;

// These methods resolve to the body because the interceptor unwraps Axios responses.
type BodyClient = Omit<AxiosInstance, 'get' | 'post' | 'patch' | 'delete'> & {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T>;
  patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T>;
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
};

export default API as BodyClient;
