'use client';

import { Client, Account, TablesDB, Storage, ID, Query, OAuthProvider } from 'appwrite';

export const APPWRITE_ENDPOINT =
  process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://dev-appwrite.hypertron.ai/v1';
export const APPWRITE_PROJECT_ID =
  process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6b0a9347000e30409e5a';
export const DATABASE_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6b0a93610010f7c648df';
export const DOCS_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DOCS_BUCKET_ID || 'foundry_docs';
export const DISPATCH_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DISPATCH_BUCKET_ID || 'dispatch_media';
export const AVATARS_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_AVATARS_BUCKET_ID || 'avatars';

const SESSION_KEY = `a_session_${APPWRITE_PROJECT_ID}`;

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

if (typeof window !== 'undefined') {
  try {
    const fallback = JSON.parse(localStorage.getItem('cookieFallback') || '{}');
    const secret = fallback[SESSION_KEY] || localStorage.getItem('foundary_session_secret');
    if (secret) client.setSession(secret);
  } catch {
    // ignore storage errors
  }
}

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);
export { ID, Query, OAuthProvider };

// Pulse-identical Dual Session Secret + Cached JWT Bridge
let _cachedJwt: { token: string; expiresAt: number } | null = null;
let _jwtNegativeUntil = 0;
let _jwtInFlight: Promise<string | null> | null = null;

export function setClientSession(secret: string) {
  if (typeof window === 'undefined' || !secret) return;
  try {
    const fallback = JSON.parse(localStorage.getItem('cookieFallback') || '{}');
    fallback[SESSION_KEY] = secret;
    localStorage.setItem('cookieFallback', JSON.stringify(fallback));
    localStorage.setItem('foundary_session_secret', secret);
  } catch {
    // ignore
  }
  client.setSession(secret);
}

export function getClientSessionSecret(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const direct = localStorage.getItem('foundary_session_secret');
    if (direct) return direct;
    const fallback = JSON.parse(localStorage.getItem('cookieFallback') || '{}');
    return fallback[SESSION_KEY] || null;
  } catch {
    return null;
  }
}

export function clearClientSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('foundary_session_secret');
    const fallback = JSON.parse(localStorage.getItem('cookieFallback') || '{}');
    delete fallback[SESSION_KEY];
    localStorage.setItem('cookieFallback', JSON.stringify(fallback));
  } catch {
    // ignore
  }
  client.setSession('');
}

export function clearAppwriteJwt() {
  _cachedJwt = null;
  _jwtNegativeUntil = 0;
  _jwtInFlight = null;
}

export function clearLocalSession() {
  clearClientSession();
  clearAppwriteJwt();
}

export async function getAppwriteJwt(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const now = Date.now();
  if (_cachedJwt && _cachedJwt.expiresAt > now) return _cachedJwt.token;
  if (_jwtNegativeUntil > now) return null;
  if (_jwtInFlight) return _jwtInFlight;

  _jwtInFlight = (async () => {
    try {
      const res = await account.createJWT();
      if (res?.jwt) {
        _cachedJwt = { token: res.jwt, expiresAt: Date.now() + 4 * 60 * 1000 };
        return res.jwt;
      }
      _jwtNegativeUntil = Date.now() + 30_000;
      return null;
    } catch {
      _jwtNegativeUntil = Date.now() + 30_000;
      return null;
    } finally {
      _jwtInFlight = null;
    }
  })();
  return _jwtInFlight;
}

export async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const jwt = await getAppwriteJwt();
  if (jwt) {
    headers['x-foundary-jwt'] = jwt;
    headers['authorization'] = `Bearer ${jwt}`;
    headers['x-appwrite-jwt'] = jwt;
  } else {
    const secret = getClientSessionSecret();
    if (secret) {
      headers['x-foundary-session'] = secret;
      headers['x-appwrite-session'] = secret;
    }
  }
  return headers;
}
