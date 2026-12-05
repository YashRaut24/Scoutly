const withoutTrailingSlash = (url) => url.replace(/\/+$/, '');

export const BACKEND_API_URL = withoutTrailingSlash(
  import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:5000'
);

export const AI_API_URL = withoutTrailingSlash(
  import.meta.env.VITE_AI_API_URL || 'http://localhost:8000'
);
