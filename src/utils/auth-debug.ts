/**
 * Debug de auth (solo diagnóstico). Activo en dev o con ?debug=1 / localStorage.bl_debug=1
 */
export function isAuthDebugEnabled(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === '1') return true;
    return localStorage.getItem('bl_debug') === '1';
  } catch {
    return false;
  }
}

type AuthErrorLike = {
  message?: string;
  name?: string;
  status?: number;
  code?: string;
  __isAuthError?: boolean;
};

export function logAuthDebug(event: string, payload?: Record<string, unknown>) {
  if (!isAuthDebugEnabled()) return;
  const safe = sanitizeDebugPayload(payload);
  // eslint-disable-next-line no-console
  console.groupCollapsed(`[auth-debug] ${event}`);
  // eslint-disable-next-line no-console
  console.log(safe);
  // eslint-disable-next-line no-console
  console.groupEnd();
}

export function logAuthError(event: string, error: unknown, extra?: Record<string, unknown>) {
  const details = serializeAuthError(error);
  const payload = { event, ...details, ...(extra ? sanitizeDebugPayload(extra) : {}) };
  // Siempre loguear errores de auth en consola (ayuda en prod también)
  // eslint-disable-next-line no-console
  console.error(`[auth] ${event}`, payload);
  try {
    if (typeof window !== 'undefined') {
      (window as any).__lastAuthDebug = payload;
      window.dispatchEvent(new CustomEvent('auth-debug', { detail: payload }));
    }
  } catch {
    // noop
  }
  return details;
}

export function serializeAuthError(error: unknown): Record<string, unknown> {
  if (!error || typeof error !== 'object') {
    return { message: String(error) };
  }
  const e = error as AuthErrorLike & Record<string, unknown>;
  const out: Record<string, unknown> = {
    name: e.name,
    message: e.message,
    status: e.status,
    code: e.code,
  };
  // Algunas versiones de supabase-js exponen propiedades extra útiles
  for (const key of ['error', 'error_description', 'error_code', '__isAuthError']) {
    if (key in e && e[key] !== undefined) out[key] = e[key];
  }
  return out;
}

export function formatAuthErrorForUi(error: unknown, fallback: string): string {
  const base = fallback;
  if (!isAuthDebugEnabled()) return base;
  const d = serializeAuthError(error);
  const parts = [base];
  const tech = [d.name, d.code ? `code=${String(d.code)}` : null, d.status ? `status=${String(d.status)}` : null]
    .filter(Boolean)
    .join(' ');
  if (d.message && String(d.message) !== base) parts.push(`Detalle: ${String(d.message)}`);
  if (tech) parts.push(`(${tech})`);
  return parts.join(' ');
}

function sanitizeDebugPayload(payload?: Record<string, unknown>) {
  if (!payload) return payload;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    const key = k.toLowerCase();
    if (key.includes('password') || key.includes('token') || key.includes('secret') || key.includes('key')) {
      out[k] = typeof v === 'string' ? `[redacted len=${v.length}]` : '[redacted]';
    } else {
      out[k] = v;
    }
  }
  return out;
}
