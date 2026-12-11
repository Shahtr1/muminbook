export interface WebTransport {
  get<T = unknown>(
    path: string,
    options?: { params?: object; signal?: AbortSignal }
  ): Promise<T>;
  post<T = unknown>(path: string, body?: unknown): Promise<T>;
  patch<T = unknown>(path: string, body?: unknown): Promise<T>;
  delete<T = unknown>(path: string): Promise<T>;
}

let configuredTransport: WebTransport | undefined;

export function configureWebTransport(transport: WebTransport) {
  configuredTransport = transport;
}

function getTransport() {
  if (!configuredTransport)
    throw new Error('Configure the web transport before loading data.');
  return configuredTransport;
}

const transport: WebTransport = {
  get: (...args) => getTransport().get(...args),
  post: (...args) => getTransport().post(...args),
  patch: (...args) => getTransport().patch(...args),
  delete: (...args) => getTransport().delete(...args),
};

export default transport;
