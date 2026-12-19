// Augment Express's Request with the authenticated user populated by requireAuth.
import 'express';

export type AuthRole = 'admin' | 'engineer' | 'store_manager';

export interface AuthUser {
  id: number;
  username: string;
  role: AuthRole;
  branch_id?: number | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
