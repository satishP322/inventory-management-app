'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CognitoUser as AWSCognitoUser,
  AuthenticationDetails,
  CognitoUserPool,
  CognitoUserSession,
  CognitoUserAttribute,
} from 'amazon-cognito-identity-js';

export interface CognitoUser {
  sub?: string;
  email?: string;
  [key: string]: any;
}

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  user: CognitoUser | null;
  userId: string | null;
  signIn: (credentials: { email: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  signUp: (data: { email: string; password: string; firstName?: string; lastName?: string; shopName?: string }) => Promise<{ success: boolean; error?: string; message?: string }>;
  signOut: () => void;
  callApi: (url: string, options?: RequestInit) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Configure Cognito User Pool
const poolData = {
  UserPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!,
  ClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID!,
};

const userPool = new CognitoUserPool(poolData);

// -----------------------------
// Local JWT Decode (No Library)
// -----------------------------
const decodeJWT = (token: string): CognitoUser | null => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decodedJson = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodedJson);
  } catch (err) {
    console.error('JWT decode failed:', err);
    return null;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<CognitoUser | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Load saved token on refresh
  useEffect(() => {
    const savedToken = localStorage.getItem('authToken');
    if (savedToken) {
      setToken(savedToken);
      const decoded = decodeJWT(savedToken);
      setUser(decoded);
      setUserId(decoded?.sub || decoded?.email || null);
    }
    setIsLoading(false);
  }, []);

  // -----------------------------
  // Sign In
  // -----------------------------
  const signIn = async ({ email, password }: { email: string; password: string }) => {
    setIsLoading(true);

    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const cognitoUser = new AWSCognitoUser({ Username: email, Pool: userPool });
      const authDetails = new AuthenticationDetails({ Username: email, Password: password });

      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session: CognitoUserSession) => {
          const idToken = session.getIdToken().getJwtToken();
          localStorage.setItem('authToken', idToken);
          setToken(idToken);

          const decoded = decodeJWT(idToken);
          setUser(decoded);
          setUserId(decoded?.sub || decoded?.email || null);

          setIsLoading(false);
          resolve({ success: true });
        },
        onFailure: (err) => {
          console.error('Sign in failed:', err);
          setIsLoading(false);
          resolve({ success: false, error: err.message });
        },
      });
    });
  };

  // -----------------------------
  // Sign Up
  // -----------------------------
  const signUp = async ({ email, password, firstName, lastName, shopName }: { email: string; password: string; firstName?: string; lastName?: string; shopName?: string }) => {
    setIsLoading(true);

    const attributes = [
      new CognitoUserAttribute({ Name: 'email', Value: email }),
      ...(firstName ? [new CognitoUserAttribute({ Name: 'given_name', Value: firstName })] : []),
      ...(lastName ? [new CognitoUserAttribute({ Name: 'family_name', Value: lastName })] : []),
    ];

    return new Promise<{ success: boolean; error?: string; message?: string }>((resolve) => {
      userPool.signUp(email, password, attributes, [], (err) => {
        setIsLoading(false);
        if (err) {
          console.error('Sign up failed:', err);
          resolve({ success: false, error: err.message });
        } else {
          resolve({ success: true, message: 'User registered successfully' });
        }
      });
    });
  };

  // -----------------------------
  // Sign Out
  // -----------------------------
  const signOut = () => {
    localStorage.removeItem('authToken');
    setToken(null);
    setUser(null);
    setUserId(null);
  };

  // -----------------------------
  // Call API Gateway
  // -----------------------------
  const callApi = async (url: string, options: RequestInit = {}) => {
    if (!token) throw new Error('Not authenticated');

    const res = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    return res.json();
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: !!token,
        isLoading,
        user,
        userId,
        signIn,
        signUp,
        signOut,
        callApi,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
