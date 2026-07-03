import { getDb } from '../config/database.js';

interface StandardTemplateResult {
  vlansCreated: number;
  ssidsCreated: number;
  devicesCreated: number;
  sdwanSpokeCreated: boolean;
  message: string;
}

/**
 * Applies the Standard Retail Template per Ruijie Retail Security Playbook (v1.0)
 * 
 * VLAN Plan (exactly as defined in playbook):
 * - VLAN 10: POS / Payments          → Strict isolation + IP-MAC binding
 * - VLAN 20: Staff / Back Office      → PPSK or 802.1X
 * - VLAN 30: Guest / Customer Wi-Fi   → Captive Portal + Client Isolation
 * - VLAN 40: CCTV / Loss Prevention   → Complete isolation + encrypted
 * - VLAN 50: IoT / Smart Devices      → Strict outbound ACL
 * - VLAN 60: Management               → Admin-only 802.1X
 */
export async function applyStandardRetailTemplate(branchId: number, createdBy?: number): Promise<StandardTemplateResult> {
  const db = getDb();
  const now = new Date().toISOString();

  // Get branch to calculate branch-specific subnet (e.g. 10.10.{branchNum}.0/24)
  const branch = db.prepare('SELECT branch_code FROM branches WHERE id = ?').get(branchId) as { branch_code: string } | undefined;
  if (!branch) throw new Error('Branch not found');

  const branchNum = parseInt(branch.branch_code.replace('BR-', '')) || 1;
  const baseThirdOctet = 10 + branchNum; // 10.10.X.0/24 style

  let vlansCreated = 0;
  let ssidsCreated = 0;
  let devicesCreated = 0;

  // === VLAN DEFINITIONS (Retail Security Playbook) ===
  const vlanDefinitions = [
    { vlan_id: 10, name: 'POS-Payments',       purpose: 'Point-of-Sale terminals & payment gateways', ip_subnet: `10.10.${baseThirdOctet}.0/24`, gateway_ip: `10.10.${baseThirdOctet}.1`, acl_notes: 'Strict ACL - only approved payment processors. IP-MAC binding enforced. No general internet.' },
    { vlan_id: 20, name: 'Staff-BackOffice',   purpose: 'Staff devices and back-office systems',     ip_subnet: `10.20.${baseThirdOctet}.0/24`, gateway_ip: `10.20.${baseThirdOctet}.1`, acl_notes: 'Role-based access via 802.1X or strong PPSK.' },
    { vlan_id: 30, name: 'Guest-Customer',     purpose: 'Customer/Guest Wi-Fi with captive portal',  ip_subnet: `10.30.${baseThirdOctet}.0/24`, gateway_ip: `10.30.${baseThirdOctet}.1`, acl_notes: 'Client isolation enabled. Bandwidth throttling. Captive portal with acceptable use policy.' },
    { vlan_id: 40, name: 'CCTV-LossPrevention',purpose: 'Surveillance cameras & NVR',                ip_subnet: `10.40.${baseThirdOctet}.0/24`, gateway_ip: `10.40.${baseThirdOctet}.1`, acl_notes: 'COMPLETE ISOLATION. Encrypted streams only. NVR access restricted to authorized security personnel.' },
    { vlan_id: 50, name: 'IoT-SmartDevices',   purpose: 'Digital signage, sensors, smart shelving',  ip_subnet: `10.50.${baseThirdOctet}.0/24`, gateway_ip: `10.50.${baseThirdOctet}.1`, acl_notes: 'Strict outbound ACL to approved cloud services only. IP-MAC binding recommended.' },
    { vlan_id: 60, name: 'Management',         purpose: 'Network infrastructure & admin access',     ip_subnet: `10.60.${baseThirdOctet}.0/24`, gateway_ip: `10.60.${baseThirdOctet}.1`, acl_notes: 'Admin-only. 802.1X enforced. Highest security controls.' },
  ];

  const insertVlan = db.prepare(`
    INSERT OR IGNORE INTO vlans (branch_id, vlan_id, name, purpose, ip_subnet, gateway_ip, acl_notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const v of vlanDefinitions) {
    const result = insertVlan.run(
      branchId, v.vlan_id, v.name, v.purpose, v.ip_subnet, v.gateway_ip, v.acl_notes, now, now
    );
    if (result.changes > 0) vlansCreated++;
  }

  // === SSID DEFINITIONS (aligned with VLANs + recommended auth) ===
  const ssidDefinitions = [
    { ssid_name: 'POS-Internal',       vlan_id: 10, auth_type: 'MAC + IP-MAC Binding', psk_value: null, client_isolation: 0, bandwidth_limit: null },
    { ssid_name: 'Staff-WiFi',         vlan_id: 20, auth_type: 'PPSK / 802.1X',        psk_value: 'Staff-Retail-2026!', client_isolation: 0, bandwidth_limit: 100 },
    { ssid_name: 'Guest-WiFi',         vlan_id: 30, auth_type: 'Captive Portal + PPSK', psk_value: null, client_isolation: 1, bandwidth_limit: 50 },
    { ssid_name: 'CCTV-Only',          vlan_id: 40, auth_type: 'MAC + IP-MAC Binding', psk_value: null, client_isolation: 0, bandwidth_limit: null },
    { ssid_name: 'IoT-Devices',        vlan_id: 50, auth_type: 'MAC / PPSK',           psk_value: 'IoT-Retail-2026!', client_isolation: 1, bandwidth_limit: 20 },
    { ssid_name: 'Mgmt-Network',       vlan_id: 60, auth_type: '802.1X',               psk_value: null, client_isolation: 0, bandwidth_limit: null },
  ];

  const insertSsid = db.prepare(`
    INSERT OR IGNORE INTO ssids (branch_id, ssid_name, vlan_id, auth_type, psk_value, client_isolation, bandwidth_limit, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of ssidDefinitions) {
    const result = insertSsid.run(
      branchId, s.ssid_name, s.vlan_id, s.auth_type, s.psk_value, s.client_isolation, s.bandwidth_limit, now, now
    );
    if (result.changes > 0) ssidsCreated++;
  }

  // === Sample Devices (Gateway + Switch + APs) ===
  const sampleDevices = [
    { device_type: 'Gateway', model: 'RG-EG2100-P', mac_address: `00:1A:2B:3C:4D:${(10 + branchNum).toString(16).padStart(2, '0')}`, ip_address: `10.60.${baseThirdOctet}.1`, status: 'online' as const },
    { device_type: 'Core Switch', model: 'RG-S2910-24GT/PoE+', mac_address: `00:1A:2B:3C:5E:${(20 + branchNum).toString(16).padStart(2, '0')}`, ip_address: `10.60.${baseThirdOctet}.10`, status: 'online' as const },
    { device_type: 'Access Point', model: 'RAP2260', mac_address: `00:1A:2B:3C:6F:${(30 + branchNum).toString(16).padStart(2, '0')}`, ip_address: `10.20.${baseThirdOctet}.50`, status: 'online' as const },
    { device_type: 'Access Point', model: 'RAP2260', mac_address: `00:1A:2B:3C:7A:${(40 + branchNum).toString(16).padStart(2, '0')}`, ip_address: `10.20.${baseThirdOctet}.51`, status: 'online' as const },
  ];

  const insertDevice = db.prepare(`
    INSERT OR IGNORE INTO devices (branch_id, device_type, model, mac_address, ip_address, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const d of sampleDevices) {
    const result = insertDevice.run(branchId, d.device_type, d.model, d.mac_address, d.ip_address, d.status, now, now);
    if (result.changes > 0) devicesCreated++;
  }

  // === Create SD-WAN Spoke record (linked to central hub) ===
  let sdwanSpokeCreated = false;
  const existingSpoke = db.prepare('SELECT id FROM sdwan_spokes WHERE branch_id = ?').get(branchId);
  if (!existingSpoke) {
    // Assume hub_id = 1 for central HQ (will be created in seed)
    db.prepare(`
      INSERT INTO sdwan_spokes (branch_id, hub_id, tunnel_status, latency_ms, jitter_ms, packet_loss, last_updated, config_json, created_at, updated_at)
      VALUES (?, 1, 'healthy', 12, 2, 0.1, ?, '{"routing_policy": "pos_cctv_priority", "same_subnet": true}', ?, ?)
    `).run(branchId, now, now, now);
    sdwanSpokeCreated = true;
  }

  // Log the action
  db.prepare(`
    INSERT INTO logs (user_id, action, entity_type, entity_id, details_json, created_at)
    VALUES (?, 'apply_standard_retail_template', 'branch', ?, ?, ?)
  `).run(createdBy || 1, branchId, JSON.stringify({ vlans: vlansCreated, ssids: ssidsCreated }), now);

  return {
    vlansCreated,
    ssidsCreated,
    devicesCreated,
    sdwanSpokeCreated,
    message: `Standard Retail Template applied successfully. ${vlansCreated} VLANs, ${ssidsCreated} SSIDs, ${devicesCreated} devices created. SD-WAN spoke ready.`
  };
}
