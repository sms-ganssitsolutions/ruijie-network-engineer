import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: Database.Database;
let dbPath: string;

/**
 * Resolve the SQLite file location.
 *
 * - When DB_PATH is set, honor it. Absolute paths are used as-is; relative
 *   paths are resolved against the current working directory (so the Docker
 *   image's DB_PATH=/app/data/ruijie-network.db lands on the mounted volume).
 * - When DB_PATH is unset/blank, fall back to the historical default of
 *   <backend>/ruijie-network.db (relative to this module).
 */
export function resolveDbPath(): string {
  const envPath = process.env.DB_PATH?.trim();
  if (envPath) {
    return path.isAbsolute(envPath) ? envPath : path.resolve(process.cwd(), envPath);
  }
  return path.join(__dirname, '../../ruijie-network.db');
}

export function initializeDatabase() {
  dbPath = resolveDbPath();
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // === FULL RUJIE RETAIL NETWORK ENGINEER SCHEMA (from approved design spec) ===
  db.exec(`
    -- Core tables
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','engineer','store_manager')),
      full_name TEXT,
      email TEXT,
      branch_id INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      city TEXT,
      state TEXT,
      zip TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','maintenance')),
      timezone TEXT DEFAULT 'America/Los_Angeles',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER
    );

    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER NOT NULL,
      device_type TEXT NOT NULL,
      model TEXT,
      mac_address TEXT,
      ip_address TEXT,
      status TEXT DEFAULT 'online' CHECK(status IN ('online','offline','warning')),
      cloud_as_device_id TEXT,
      last_seen TEXT,
      metadata_json TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vlans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER NOT NULL,
      vlan_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      purpose TEXT,
      ip_subnet TEXT,
      gateway_ip TEXT,
      dhcp_start TEXT,
      dhcp_end TEXT,
      acl_notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
      UNIQUE(branch_id, vlan_id)
    );

    CREATE TABLE IF NOT EXISTS ssids (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER NOT NULL,
      ssid_name TEXT NOT NULL,
      vlan_id INTEGER,
      auth_type TEXT,
      psk_value TEXT,
      radius_profile TEXT,
      client_isolation INTEGER DEFAULT 0,
      bandwidth_limit INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sdwan_hubs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      central_branch_id INTEGER,
      hub_model TEXT,
      public_ip TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sdwan_spokes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER NOT NULL,
      hub_id INTEGER,
      tunnel_status TEXT DEFAULT 'healthy' CHECK(tunnel_status IN ('healthy','degraded','critical','down')),
      latency_ms INTEGER,
      jitter_ms INTEGER,
      packet_loss REAL,
      last_updated TEXT,
      config_json TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      category TEXT,
      config_json TEXT,
      cloud_as_template_id TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      severity TEXT CHECK(severity IN ('info','warning','high','critical')),
      category TEXT,
      title TEXT NOT NULL,
      description TEXT,
      source TEXT,
      resolved INTEGER DEFAULT 0,
      resolved_at TEXT,
      resolved_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      details_json TEXT,
      ip_address TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Extended tables for rich dashboards & tools
    CREATE TABLE IF NOT EXISTS metrics_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      snapshot_time TEXT DEFAULT CURRENT_TIMESTAMP,
      gateway_cpu REAL,
      gateway_mem REAL,
      ap_count INTEGER,
      ap_avg_load REAL,
      switch_poe_used REAL,
      switch_poe_total REAL,
      pos_latency_ms INTEGER,
      cctv_bandwidth_mbps REAL,
      guest_clients INTEGER,
      sdwan_tunnel_uptime_pct REAL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS handover_docs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      doc_type TEXT DEFAULT 'standard',
      content_markdown TEXT,
      generated_by INTEGER,
      generated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS deployment_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      task_type TEXT,
      status TEXT DEFAULT 'pending',
      payload_json TEXT,
      result_json TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Indexes for performance
    CREATE INDEX IF NOT EXISTS idx_branches_code ON branches(branch_code);
    CREATE INDEX IF NOT EXISTS idx_devices_branch ON devices(branch_id);
    CREATE INDEX IF NOT EXISTS idx_vlans_branch ON vlans(branch_id);
    CREATE INDEX IF NOT EXISTS idx_ssids_branch ON ssids(branch_id);
    CREATE INDEX IF NOT EXISTS idx_sdwan_spokes_branch ON sdwan_spokes(branch_id);
    CREATE INDEX IF NOT EXISTS idx_alerts_branch ON alerts(branch_id);
    CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_metrics_branch_time ON metrics_snapshots(branch_id, snapshot_time);
  `);

  console.log(`✅ SQLite database initialized (${dbPath})`);
  return db;
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

/**
 * Absolute path of the SQLite file currently in use. Falls back to the
 * resolved path when the DB has not been initialized yet, so callers (e.g.
 * the health endpoint) always report the location that would actually open.
 */
export function getDbPath(): string {
  return dbPath ?? resolveDbPath();
}
