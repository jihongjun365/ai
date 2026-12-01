import { readStored, writeStored } from '@/lib/storage';
import { hashPassword, matchesPassword } from './password';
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
  saveCreditLog,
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
  return readStored<Record<string, string>>(PASSWORD_STORE_KEY, {});
}

async function savePassword(email: string, password: string) {
  const digest = await hashPassword(password);
  writeStored(PASSWORD_STORE_KEY, { ...getPasswordStore(), [email]: digest });
}

async function verifyPassword(email: string, password: string): Promise<boolean> {
  const stored = getPasswordStore()[email];
  if (typeof stored !== 'string') return false;
  if (stored.startsWith('pbkdf2$')) return matchesPassword(password, stored);
  // Migrate legacy plaintext only after a successful sign-in.
  if (stored !== password) return false;
  await savePassword(email, password);
  return true;
}

// --- Sign Up ---
export async function signUp(params: SignUpParams): Promise<AuthResponse> {
  const { password, name } = params;
  const email = params.email.trim().toLowerCase();

  // 验证
  if (!email || !password) {
    return { success: false, error: 'Email and password are required' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, error: 'Invalid email address' };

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

  const passwordDigest = await hashPassword(password);
  // Recheck after asynchronous hashing to avoid duplicate concurrent signups.
  if (getUserByEmail(email)) return { success: false, error: 'Email already registered' };
  writeStored(PASSWORD_STORE_KEY, { ...getPasswordStore(), [email]: passwordDigest });
  createUser(newUser);

  // 添加 credit log（注册奖励）
  saveCreditLog({
      id: generateId('credit'),
      userId: newUser.id,
      amount: 10,
      type: 'signup',
      description: 'Welcome bonus: 10 free credits',
      createdAt: new Date(),
  });

  setCurrentUser(newUser);
  return { success: true, user: newUser };
}

// --- Sign In ---
export async function signIn(params: SignInParams): Promise<AuthResponse> {
  const { password } = params;
  const email = params.email.trim().toLowerCase();

  if (!email || !password) {
    return { success: false, error: 'Email and password are required' };
  }

  // 验证密码
  if (!(await verifyPassword(email, password))) {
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

  // Profile edits must not replace identity, plan, or credits.
  const updated = updateUser(current.id, { name: updates.name ?? current.name });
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
