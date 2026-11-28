const defaultApiUrl = import.meta.env.DEV
  ? 'http://localhost:4000'
  : 'https://cargo-be.onrender.com';

export const API_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, '');
