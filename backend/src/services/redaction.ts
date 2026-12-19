import type { AuthRole } from '../types/express.js';

/** Roles allowed to see Wi-Fi pre-shared keys. Everyone else gets them redacted. */
const PSK_ROLES: readonly AuthRole[] = ['admin', 'engineer'];

export function canSeePsk(role: AuthRole | undefined): boolean {
  return role !== undefined && PSK_ROLES.includes(role);
}

/** Return SSID rows with `psk_value` replaced by null unless the role may see it. */
export function redactSsids<T extends { psk_value?: unknown }>(rows: T[], role: AuthRole | undefined): T[] {
  if (canSeePsk(role)) return rows;
  return rows.map((row) => ({ ...row, psk_value: null }));
}
