import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { getDb } from './config/database.js';
import authRouter from './routes/auth.routes.js';
import branchesRouter from './routes/branches.routes.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { diagnose } from './services/ai-troubleshooter.service.js';

/**
 * Build the Express application. The database must already be initialized
 * (see initializeDatabase); this function wires middleware and routes only,
 * so it can be imported by tests without starting a listener.
 */
export function createApp(): express.Express {
  const app = express();

  // Security & middleware
  app.use(helmet());
  app.use(
    cors({
      origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));

  // Enhanced Health Check
  app.get('/api/v1/health', (req, res) => {
    const db = getDb();
    let dbStatus = 'healthy';

    try {
      db.prepare('SELECT 1').get();
    } catch (e) {
      dbStatus = 'unhealthy';
    }

    res.json({
      status: dbStatus === 'healthy' ? 'healthy' : 'degraded',
      service: 'ruijie-retail-network-engineer-backend',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: {
        status: dbStatus,
        type: 'SQLite (better-sqlite3)',
        path: process.env.DB_PATH || 'ruijie-network.db',
      },
      features: {
        cloud_as_mode: process.env.CLOUD_AS_MODE || 'MOCK',
        playbook_aligned: true,
        offline_capable: true,
      },
    });
  });

  // Auth endpoints are public (login) or self-guarded (me).
  app.use('/api/v1/auth', authRouter);

  // Everything below the branches router requires a valid JWT.
  app.use('/api/v1/branches', requireAuth, branchesRouter);

  // Simple AI diagnose endpoint (using the service) — authenticated.
  app.post('/api/v1/ai/diagnose', requireAuth, (req, res) => {
    try {
      const { category, symptoms, branchId } = req.body;
      const result = diagnose(category, symptoms || '', branchId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API info
  app.get('/api/v1', (req, res) => {
    res.json({
      message: 'Ruijie Retail Network Engineer API v1',
      status: 'operational',
      features: [
        'Full Retail Security Playbook VLAN/SSID generation',
        'Cloud-AS mock proxy with DB mutation',
        'POS & CCTV validators',
        'AI rule-based troubleshooter',
      ],
    });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Error handler
  app.use(
    (err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error(err);
      res.status(500).json({ error: 'Internal server error', message: err.message });
    }
  );

  return app;
}
