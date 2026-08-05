const DEFAULT_LOCAL_API_URL = 'http://localhost:5001/api/v1';

function apiUrlFromBase(baseUrl: string) {
  return `${baseUrl.replace(/\/$/, '')}/api/v1`;
}

export const HR_BACKEND_URL =
  process.env.BACKEND_INTERNAL_API_URL ||
  (process.env.BACKEND_INTERNAL_URL ? apiUrlFromBase(process.env.BACKEND_INTERNAL_URL) : undefined) ||
  (process.env.NODE_ENV === 'development' ? DEFAULT_LOCAL_API_URL : undefined) ||
  process.env.NEXT_PUBLIC_API_URL ||
  DEFAULT_LOCAL_API_URL;
