export const backendApiUrl = import.meta.env.PROD
  ? "/api/proxy"
  : import.meta.env.VITE_API_BASE_URL;
