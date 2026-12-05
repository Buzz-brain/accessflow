import { apiGet, apiPost } from '@/src/api/client';
import { endpoints } from '@/src/api/endpoints';
import type { Account, AccessibilityPreferences, SafeUser } from '@/src/types/models';

export interface LoginData {
  token: string;
  user: SafeUser;
  account: Account;
}

export interface RegisterData {
  user: SafeUser;
  account: Account;
  preferences: Pick<AccessibilityPreferences, 'voiceGuidanceEnabled' | 'privacyMode'>;
}

export interface MeData {
  user: SafeUser;
  account: Account;
}

export async function login(identifier: string, password: string) {
  return apiPost<LoginData>(endpoints.auth.login, { identifier, password });
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  username?: string;
  password: string;
  transactionPin: string;
}

export async function register(input: RegisterInput) {
  return apiPost<RegisterData>(endpoints.auth.register, input);
}

export async function setTransactionPin(password: string, transactionPin: string) {
  return apiPost<undefined>(endpoints.auth.transactionPin, { password, transactionPin });
}

export async function getCurrentUser() {
  return apiGet<MeData>(endpoints.auth.me);
}
