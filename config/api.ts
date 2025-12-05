// API Configuration for Next.js
export const API_CONFIG = {
  BASE_URL:
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://your-api-gateway-id.execute-api.region.amazonaws.com/prod',

  COGNITO: {
    USER_POOL_ID:
    process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || 'your-user-pool-id',
    CLIENT_ID: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || 'your-client-id',
    REGION: process.env.NEXT_PUBLIC_AWS_REGION || 'us-east-1',
  },

  ENDPOINTS: {
    AUTH: { ME: '/auth/me' },
    SHOPS: '/shops',
    PRODUCTS: '/products',
    INVENTORY: '/inventory',
    SALES: '/sales',
    ALERTS: '/alerts',
  },

  USE_MOCK_DATA: true,
};

/**
 * Get authentication header for fetch requests
 * Works in both client (localStorage) and server (pass token)
 * @param token Optional token to use (SSR or custom)
 */
export const getAuthHeader = (token?: string): Record<string, string> => {
  let authToken = token;

  // If running on client and token not provided, get from localStorage
  if (typeof window !== 'undefined' && !authToken) {
    authToken = localStorage.getItem('authToken') || undefined;
  }

  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
};
