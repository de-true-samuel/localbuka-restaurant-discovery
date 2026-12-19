import { apiRequest } from './apiClient';
import type { AuthResponse, User } from '../types/api';

export interface SignupPayload {
  displayName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function signupRequest(payload: SignupPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: payload,
  });
}

export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchMeRequest(): Promise<{ user: User }> {
  return apiRequest<{ user: User }>('/auth/me');
}
