#!/usr/bin/env node
/**
 * Diagnóstico de config auth (no imprime secretos).
 * Uso: node scripts/diagnose-auth.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envPath = path.join(root, '.env');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const out = {};
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = { ...loadEnvFile(envPath), ...process.env };
const keys = ['PUBLIC_SUPABASE_URL', 'PUBLIC_SUPABASE_ANON_KEY', 'PUBLIC_SITE_URL'];

console.log('== Diagnóstico Auth / Supabase ==');
console.log(`.env: ${fs.existsSync(envPath) ? 'encontrado' : 'NO encontrado'}`);

for (const key of keys) {
  const value = env[key];
  if (!value) {
    console.log(`[FALTA] ${key}`);
    continue;
  }
  if (key === 'PUBLIC_SUPABASE_ANON_KEY') {
    console.log(`[OK] ${key}: presente (len=${value.length}, prefix=${value.slice(0, 8)}...)`);
  } else {
    console.log(`[OK] ${key}: ${value}`);
  }
}

const siteUrl = env.PUBLIC_SITE_URL;
const supabaseUrl = env.PUBLIC_SUPABASE_URL;

if (siteUrl) {
  try {
    const u = new URL(siteUrl);
    console.log(`PUBLIC_SITE_URL origin: ${u.origin}`);
    if (u.pathname !== '/' && u.pathname !== '') console.log('[WARN] PUBLIC_SITE_URL tiene path; normalmente debe ser solo origen (ej. http://localhost:4321)');
    if (siteUrl.endsWith('/')) console.log('[WARN] PUBLIC_SITE_URL termina con "/" (puede duplicar slashes en redirects)');
    const confirm = new URL('/auth/confirm', u.origin);
    confirm.searchParams.set('next', '/mi-cv');
    const recovery = new URL('/auth/actualizar-contrasena', u.origin);
    recovery.searchParams.set('next', '/mi-cv');
    console.log('Redirect esperado (signup):', confirm.toString());
    console.log('Redirect esperado (recovery):', recovery.toString());
    console.log('Redirect esperado (OAuth):', confirm.toString());
    console.log('Asegurate de permitir en Supabase Auth > URL Configuration > Redirect URLs:');
    console.log(`  - ${new URL('/auth/confirm', u.origin).toString()}`);
    console.log(`  - ${new URL('/auth/actualizar-contrasena', u.origin).toString()}`);
  } catch (e) {
    console.log('[ERROR] PUBLIC_SITE_URL no es una URL válida:', e.message);
  }
}

if (supabaseUrl) {
  try {
    const u = new URL(supabaseUrl);
    if (!u.hostname.endsWith('.supabase.co')) console.log('[WARN] PUBLIC_SUPABASE_URL no parece ser un host *.supabase.co');
    if (u.pathname !== '/' && u.pathname !== '') console.log('[WARN] PUBLIC_SUPABASE_URL no debería tener path');
  } catch (e) {
    console.log('[ERROR] PUBLIC_SUPABASE_URL no es una URL válida:', e.message);
  }
}

console.log('\nTips:');
console.log('- "Invalid path specified in request URL" suele ser redirectTo no permitido en Supabase Auth (Redirect URLs) o Site URL mal configurada.');
console.log('- En dev abrí /login?debug=1 para ver detalle de errores en UI y consola.');
console.log('- Revisá consola del navegador: [auth] ... muestra message/status/code.');