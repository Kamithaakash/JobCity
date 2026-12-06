import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getEnv } from '@/lib/env';
import { ForbiddenError, UnauthorizedError } from '@/domain/errors';
import type { AdminRole } from '@/domain/job';

export interface AdminPrincipal {
  email: string;
  role: AdminRole;
}

export interface AdminLookup {
  findActiveByEmail(email: string): Promise<{ email: string; role: AdminRole } | null>;
}

let cachedJwksTeam: string | null = null;
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks(teamDomain: string) {
  if (cachedJwks && cachedJwksTeam === teamDomain) return cachedJwks;
  const normalized = teamDomain.replace(/\/$/, '');
  cachedJwks = createRemoteJWKSet(new URL(`${normalized}/cdn-cgi/access/certs`));
  cachedJwksTeam = teamDomain;
  return cachedJwks;
}

/**
 * Verifies Cloudflare Access JWT + checks server-side `admins` allowlist (SRS SEC-02/03).
 * UI hiding is never authorization; every admin route must call this.
 */
export async function requireAdmin(
  request: Request,
  adminRepo: AdminLookup,
  requiredRole: AdminRole = 'EDITOR',
): Promise<AdminPrincipal> {
  const env = getEnv();
  let email: string | null = null;

  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (jwt) {
    if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) {
      throw new UnauthorizedError('Cloudflare Access is not configured');
    }
    try {
      const jwks = getJwks(env.CF_ACCESS_TEAM_DOMAIN);
      const { payload } = await jwtVerify(jwt, jwks, {
        issuer: env.CF_ACCESS_TEAM_DOMAIN.replace(/\/$/, ''),
        audience: env.CF_ACCESS_AUD,
      });
      if (typeof payload.email === 'string' && payload.email.includes('@')) {
        email = payload.email.toLowerCase();
      }
    } catch {
      throw new UnauthorizedError('Invalid Cloudflare Access token');
    }
  } else if (env.NODE_ENV === 'development' && env.DEV_ADMIN_EMAIL) {
    // Explicit local-dev-only fallback; never active in production
    email = env.DEV_ADMIN_EMAIL.toLowerCase();
  }

  if (!email) {
    throw new UnauthorizedError('Admin authentication required');
  }

  const record = await adminRepo.findActiveByEmail(email);
  if (!record) {
    throw new ForbiddenError('Account is not authorized for admin access');
  }

  if (requiredRole === 'ADMIN' && record.role !== 'ADMIN') {
    throw new ForbiddenError('Administrator role required for this action');
  }

  return record;
}
