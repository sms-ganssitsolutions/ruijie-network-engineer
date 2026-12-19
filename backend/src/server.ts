import dotenv from 'dotenv';
import { initializeDatabase } from './config/database.js';
import { createApp } from './app.js';

dotenv.config();

const PORT = process.env.PORT || 4000;

// Initialize SQLite + run migrations, then build the app.
initializeDatabase();
const app = createApp();

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   ██████╗ ██╗   ██╗██╗     ██╗     ██╗███████╗                               ║
║   ██╔══██╗██║   ██║██║     ██║     ██║██╔════╝                               ║
║   ██████╔╝██║   ██║██║     ██║     ██║█████╗                                 ║
║   ██╔══██╗██║   ██║██║     ██║     ██║██╔══╝                                 ║
║   ██║  ██║╚██████╔╝███████╗███████╗██║███████╗                               ║
║   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚══════╝╚═╝╚══════╝                               ║
║                                                                              ║
║   Retail Network Engineer Platform  •  v1.0.0  •  July 2026                  ║
║                                                                              ║
║   Cloud-AS  •  SD-WAN  •  POS/CCTV Isolation  •  AI Troubleshooter           ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
`);

  console.log(`🚀 Backend ready on http://localhost:${PORT}`);
  console.log(`   Health check:     http://localhost:${PORT}/api/v1/health`);
  console.log(`   API root:         http://localhost:${PORT}/api/v1`);
  console.log(`   Frontend:         http://localhost:5173`);
  console.log(``);
  console.log(`   Run "npm run demo" from project root for instant seeded demo`);
  console.log(`   See DEMO.md for full demo guide and talking points`);
  console.log(``);
});
