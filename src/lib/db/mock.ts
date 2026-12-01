/**
 * Mock Database - 本地存储版本
 * 真实部署时替换为 Supabase/PostgreSQL
 */

import type { User, ValidationReport, CreditLog } from '@/types';

const STORAGE_KEYS = {
  USERS: 'vk_users',
  REPORTS: 'vk_reports',
  CREDITS: 'vk_credits',
  CURRENT_USER: 'vk_current_user',
};

// --- Users ---
export function getUsers(): User[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUsers(users: User[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return getUsers().find(u => u.email === email);
}

export function createUser(user: User) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  return user;
}

export function updateUser(id: string, updates: Partial<User>) {
  const users = getUsers();
  const idx = users.findIndex(u => u.id === id);
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...updates };
    saveUsers(users);
    return users[idx];
  }
  return null;
}

// --- Current User Session ---
export function setCurrentUser(user: User | null) {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  return data ? JSON.parse(data) : null;
}

// --- Reports ---
export function getReports(userId: string): ValidationReport[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.REPORTS);
  const all: ValidationReport[] = data ? JSON.parse(data) : [];
  return all.filter(r => r.userId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function saveReport(report: ValidationReport) {
  if (typeof window === 'undefined') return;
  const data = localStorage.getItem(STORAGE_KEYS.REPORTS);
  const all: ValidationReport[] = data ? JSON.parse(data) : [];
  all.push(report);
  localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(all));
}

export function getReportById(id: string): ValidationReport | undefined {
  if (typeof window === 'undefined') return undefined;
  const data = localStorage.getItem(STORAGE_KEYS.REPORTS);
  const all: ValidationReport[] = data ? JSON.parse(data) : [];
  return all.find(r => r.id === id);
}

export function deleteReport(id: string) {
  if (typeof window === 'undefined') return;
  const data = localStorage.getItem(STORAGE_KEYS.REPORTS);
  const all: ValidationReport[] = data ? JSON.parse(data) : [];
  const filtered = all.filter(r => r.id !== id);
  localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(filtered));
}

// --- Credit Logs ---
export function getCreditLogs(userId: string): CreditLog[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.CREDITS);
  const all: CreditLog[] = data ? JSON.parse(data) : [];
  return all.filter(c => c.userId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function saveCreditLog(log: CreditLog) {
  if (typeof window === 'undefined') return;
  const data = localStorage.getItem(STORAGE_KEYS.CREDITS);
  const all: CreditLog[] = data ? JSON.parse(data) : [];
  all.push(log);
  localStorage.setItem(STORAGE_KEYS.CREDITS, JSON.stringify(all));
}

// --- Admin: Get All ---
export function getAllReports(): ValidationReport[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.REPORTS);
  return data ? JSON.parse(data) : [];
}

export function getAllCreditLogs(): CreditLog[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.CREDITS);
  return data ? JSON.parse(data) : [];
}

// --- Database Object (for flywheel algorithm) ---
export function getDB() {
  return {
    users: getUsers(),
    reports: getAllReports(),
    credits: getAllCreditLogs(),
    outcomes: typeof window !== 'undefined' 
      ? JSON.parse(localStorage.getItem('vk_outcomes') || '[]')
      : [],
    referrals: typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('vk_referrals') || '[]')
      : [],
  };
}
