import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { supabase } from './supabase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'your-secret-key-change-in-production'
);

const JWT_EXPIRATION = '7d';

export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function generateToken(userId: string, email: string): Promise<string> {
  const token = await new SignJWT({ userId, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRATION)
    .sign(JWT_SECRET);

  return token;
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch (error) {
    return null;
  }
}

export async function createUser(email: string, password: string, name: string): Promise<User | null> {
  try {
    const passwordHash = await hashPassword(password);

    const { data, error } = await supabase
      .from('users')
      .insert([{
        email,
        password_hash: passwordHash,
        name,
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating user:', error);
      return null;
    }

    return {
      id: data.id,
      email: data.email,
      name: data.name,
      created_at: data.created_at,
    };
  } catch (error) {
    console.error('Error creating user:', error);
    return null;
  }
}

export async function authenticateUser(email: string, password: string): Promise<{ user: User; token: string } | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const isValid = await verifyPassword(password, data.password_hash);

    if (!isValid) {
      return null;
    }

    const token = await generateToken(data.id, data.email);

    return {
      user: {
        id: data.id,
        email: data.email,
        name: data.name,
        created_at: data.created_at,
      },
      token,
    };
  } catch (error) {
    console.error('Error authenticating user:', error);
    return null;
  }
}

export async function getUserFromToken(token: string): Promise<User | null> {
  const payload = await verifyToken(token);

  if (!payload) {
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, email, name, created_at')
      .eq('id', payload.userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error getting user from token:', error);
    return null;
  }
}

export async function setUserContext(userId: string) {
  await supabase.rpc('set_config', {
    parameter: 'app.user_id',
    value: userId,
  });
}
