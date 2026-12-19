import { initializeDatabase, getDb } from '../config/database.js';
import { applyStandardRetailTemplate } from '../services/branch.service.js';

async function seed() {
  try {
    console.log('🌱 Seeding Ruijie Retail Network Engineer database...');

    // Initialize the database
    await initializeDatabase();
    const db = getDb();

    // === Create HQ / Central Hub (BR-000) ===
    let hqId: number;
    const existingHQ = db.prepare('SELECT id FROM branches WHERE branch_code = ?').get('BR-000') as { id: number } | undefined;

    if (!existingHQ) {
      const hqResult = db.prepare(`
        INSERT INTO branches (branch_code, name, address, city, state, status, notes, created_by)
        VALUES ('BR-000', 'Franchise Headquarters', '1200 Corporate Center Dr', 'Los Angeles', 'CA', 'active', 'Central SD-WAN Hub + NOC', 1)
      `).run();
      hqId = hqResult.lastInsertRowid as number;
      console.log('✅ Created HQ (BR-000)');
    } else {
      hqId = existingHQ.id;
      console.log('ℹ️  HQ (BR-000) already exists');
    }

    // Create central SD-WAN Hub
    const existingHub = db.prepare('SELECT id FROM sdwan_hubs WHERE central_branch_id = ?').get(hqId);
    if (!existingHub) {
      db.prepare(`
        INSERT INTO sdwan_hubs (central_branch_id, hub_model, public_ip, status)
        VALUES (?, 'RG-EG3250', '203.0.113.10', 'active')
      `).run(hqId);
      console.log('✅ Created central SD-WAN Hub');
    }

    // === Create 5 Realistic Retail Branches ===
    const branchesToCreate = [
      { code: 'BR-001', name: 'Downtown Flagship', city: 'Los Angeles', state: 'CA', address: '500 S Broadway' },
      { code: 'BR-002', name: 'Westfield Century City', city: 'Los Angeles', state: 'CA', address: '10250 Santa Monica Blvd' },
      { code: 'BR-003', name: 'South Coast Plaza', city: 'Costa Mesa', state: 'CA', address: '3333 Bristol St' },
      { code: 'BR-004', name: 'Stanford Shopping Center', city: 'Palo Alto', state: 'CA', address: '180 El Camino Real' },
      { code: 'BR-005', name: 'Fashion Valley', city: 'San Diego', state: 'CA', address: '7007 Friars Rd' },
    ];

    for (const b of branchesToCreate) {
      let branchId: number;
      const existing = db.prepare('SELECT id FROM branches WHERE branch_code = ?').get(b.code) as { id: number } | undefined;

      if (!existing) {
        const result = db.prepare(`
          INSERT INTO branches (branch_code, name, address, city, state, status, created_by)
          VALUES (?, ?, ?, ?, ?, 'active', 1)
        `).run(b.code, b.name, b.address, b.city, b.state);
        branchId = result.lastInsertRowid as number;
        console.log(`✅ Created branch ${b.code} - ${b.name}`);
      } else {
        branchId = existing.id;
        console.log(`ℹ️  Branch ${b.code} already exists`);
      }

      // Apply the full Standard Retail Template
      try {
        await applyStandardRetailTemplate(branchId, 1);
        console.log(`   → Applied Standard Retail Template to ${b.code}`);
      } catch (e: any) {
        console.log(`   → Template already applied or error for ${b.code}: ${e.message}`);
      }

      // Add varied SD-WAN health for demo realism
      const healthStates = ['healthy', 'healthy', 'healthy', 'degraded', 'healthy'];
      const idx = branchesToCreate.indexOf(b);

      db.prepare(`
        UPDATE sdwan_spokes
        SET tunnel_status = ?, latency_ms = ?, jitter_ms = ?, packet_loss = ?
        WHERE branch_id = ?
      `).run(
        healthStates[idx],
        idx === 3 ? 48 : 12 + idx * 3,
        idx === 3 ? 8 : 2,
        idx === 3 ? 1.2 : 0.1,
        branchId
      );

      // Add some sample metrics
      db.prepare(`
        INSERT OR IGNORE INTO metrics_snapshots
        (branch_id, gateway_cpu, gateway_mem, ap_count, ap_avg_load, switch_poe_used, switch_poe_total, pos_latency_ms, cctv_bandwidth_mbps, guest_clients, sdwan_tunnel_uptime_pct)
        VALUES (?, ?, ?, 4, ?, 280, 370, ?, 45, 38, ?)
      `).run(
        branchId,
        35 + idx * 8,
        62 + idx * 3,
        idx === 3 ? 67 : 18,
        idx === 3 ? 45 : 12,
        idx === 3 ? 94.2 : 99.7
      );

      // Add alerts on degraded branch for demo
      if (idx === 3) {
        db.prepare(`
          INSERT OR IGNORE INTO alerts (branch_id, severity, category, title, description, source)
          VALUES (?, 'warning', 'SD-WAN', 'SD-WAN tunnel degraded', 'Latency increased to 48ms on BR-004 → HQ tunnel', 'cloud-as')
        `).run(branchId);
      }
    }

    // Create demo users if they don't exist
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    if (userCount.count === 0) {
      const { default: bcrypt } = await import('bcryptjs');
      const adminHash = bcrypt.hashSync('admin123', 10);
      const engineerHash = bcrypt.hashSync('engineer123', 10);
      const storeHash = bcrypt.hashSync('store123', 10);

      db.prepare(`
        INSERT INTO users (username, password_hash, role, full_name, email)
        VALUES
          ('admin', ?, 'admin', 'Sarah Chen', 'sarah.chen@franchise.com'),
          ('engineer1', ?, 'engineer', 'Marcus Rodriguez', 'marcus@ruijie-demo.com'),
          ('store001', ?, 'store_manager', 'Lisa Park - BR-001', 'lisa.park@store001.com')
      `).run(adminHash, engineerHash, storeHash);

      console.log('✅ Created demo users (admin/admin123, engineer1/engineer123, store001/store123)');
    }

    console.log('\n🎉 Seed complete! You now have HQ + 5 realistic retail branches with full configurations.');
    console.log('   Run the app and go to the Branches page to see everything.');

  } catch (error: any) {
    console.error('\n❌ Seed failed with error:');
    console.error(error);
    process.exit(1);
  }
}

seed();