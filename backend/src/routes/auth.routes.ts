import { Router } from 'express';
import { z } from 'zod';
import { login } from '../services/auth.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

// POST /api/v1/auth/login — exchange credentials for a JWT.
router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'username and password are required' });
  }

  const result = login(parsed.data.username, parsed.data.password);
  if (!result) {
    // Generic message — never reveal whether the username exists.
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  res.json(result);
});

// GET /api/v1/auth/me — return the current authenticated user.
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
