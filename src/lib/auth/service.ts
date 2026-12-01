/**
 * Auth Service - 用户认证
 * Mock 版本，真实部署时替换为 Supabase Auth / NextAuth
 */

import { generateId } from '@/lib/utils';
import type { User } from '@/types';
import {
  getUserByEmail,
  createUser,
  setCurrentUser,
  getCurrentUser,
  updateUser,
} from '@/lib/db/mock';

export interface SignUpParams {
  email: string;
  password: string;
  name?: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
}

// 密码存储（生产环境应该用 bcrypt）
const PASSWORD_STORE_KEY = 'vk_passwords';

function getPasswordStore(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const data = localStorage.getItem(PASSWORD_STORE_KEY);
  return data ? JSON.parse(data) : {};
}

function savePassword(email: string, password: string) {
  if (typeof window === 'undefined') return;
  const store = getPasswordStore();
  store[email] = password; // TODO: 生产环境用 bcrypt
  localStorage.setItem(PASSWORD_STORE_KEY, JSON.stringify(store));
}

function verifyPassword(email: string, password: string): boolean {
  const store = getPasswordStore();
  return store[email] === password;
}

// --- Sign Up ---
export async function signUp(params: SignUpParams): Promise<AuthResponse> {
  const { email, password, name } = params;

  // 验证
  if (!email || !password) {
    return { success: false, error: 'Email and password are required' };
  }

  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }

  // 检查邮箱是否已注册
  const existingUser = getUserByEmail(email);
  if (existingUser) {
    return { success: false, error: 'Email already registered' };
  }

  // 创建用户
  const newUser: User = {
    id: generateId('user'),
    email,
    name: name || email.split('@')[0],
    credits: 10, // 新用户送 10 credits
    plan: 'free',
    createdAt: new Date(),
  };

  createUser(newUser);
  savePassword(email, password);

  // 添加 credit log（注册奖励）
  import('@/lib/db/mock').then(({ saveCreditLog }) => {
    saveCreditLog({
      id: generateId('credit'),
      userId: newUser.id,
      amount: 10,
      type: 'signup',
      description: 'Welcome bonus: 10 free credits',
      createdAt: new Date(),
    });
  });

  setCurrentUser(newUser);
  return { success: true, user: newUser };
}

// --- Sign In ---
export async function signIn(params: SignInParams): Promise<AuthResponse> {
  const { email, password } = params;

  if (!email || !password) {
    return { success: false, error: 'Email and password are required' };
  }

  // 验证密码
  if (!verifyPassword(email, password)) {
    return { success: false, error: 'Invalid email or password' };
  }

  const user = getUserByEmail(email);
  if (!user) {
    return { success: false, error: 'User not found' };
  }

  setCurrentUser(user);
  return { success: true, user };
}

// --- Sign Out ---
export async function signOut(): Promise<void> {
  setCurrentUser(null);
}

// --- Get Current User ---
export async function getCurrentUserAsync(): Promise<User | null> {
  return getCurrentUser();
}

// --- Update User ---
export async function updateCurrentUser(updates: Partial<User>): Promise<User | null> {
  const current = getCurrentUser();
  if (!current) return null;

  const updated = updateUser(current.id, updates);
  if (updated) {
    setCurrentUser(updated);
    return updated;
  }
  return null;
}

// --- Demo: Quick Login ---
export async function demoLogin(): Promise<AuthResponse> {
  const demoEmail = 'demo@verifykit.com';
  const demoPassword = 'demo123';

  // 如果 demo 用户不存在，创建
  const existing = getUserByEmail(demoEmail);
  if (!existing) {
    await signUp({
      email: demoEmail,
      password: demoPassword,
      name: 'Demo User',
    });
  }

  return signIn({ email: demoEmail, password: demoPassword });
}
