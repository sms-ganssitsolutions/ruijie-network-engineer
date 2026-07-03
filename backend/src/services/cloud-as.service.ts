import { getDb } from '../config/database.js';

const CLOUD_AS_MODE = (process.env.CLOUD_AS_MODE || 'MOCK').toUpperCase() as 'MOCK' | 'LIVE';

interface CloudAsResponse<T = any> {
  success: boolean;
  data?: T;
  message: string;
  cloud_as_id?: string;
  mode: 'MOCK' | 'LIVE';
}

/**
 * Cloud-AS Proxy Service
 * - MOCK mode: Realistic simulation that mutates local DB state (perfect for offline/field use)
 * - LIVE mode: Calls real Cloud-AS APIs (when credentials provided)
 */
export class CloudAsService {
  private db = getDb();

  async onboardDevice(branchId: number, deviceData: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const cloudAsId = `CAS-${Date.now().toString(36).toUpperCase()}`;
      
      // Update device with Cloud-AS ID
      this.db.prepare(`
        UPDATE devices SET cloud_as_device_id = ?, status = 'online', last_seen = ? 
        WHERE id = ? AND branch_id = ?
      `).run(cloudAsId, new Date().toISOString(), deviceData.device_id || 1, branchId);

      this.logAction('cloud_as_device_onboard', branchId, { device: deviceData, cloud_as_id: cloudAsId });

      return {
        success: true,
        data: { cloud_as_device_id: cloudAsId, status: 'provisioned' },
        message: 'Device onboarded successfully (MOCK)',
        cloud_as_id: cloudAsId,
        mode: 'MOCK'
      };
    }
    // LIVE mode would use axios/fetch here with real credentials
    return { success: false, message: 'LIVE mode not yet configured', mode: 'LIVE' };
  }

  async createVlan(branchId: number, vlanData: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const cloudAsId = `VLAN-CAS-${Date.now()}`;
      
      this.db.prepare(`
        UPDATE vlans SET metadata_json = json_set(COALESCE(metadata_json, '{}'), '$.cloud_as_id', ?) 
        WHERE branch_id = ? AND vlan_id = ?
      `).run(cloudAsId, branchId, vlanData.vlan_id);

      this.logAction('cloud_as_vlan_create', branchId, { vlan: vlanData.vlan_id, cloud_as_id: cloudAsId });

      return {
        success: true,
        data: { cloud_as_vlan_id: cloudAsId },
        message: `VLAN ${vlanData.vlan_id} created in Cloud-AS (MOCK)`,
        cloud_as_id: cloudAsId,
        mode: 'MOCK'
      };
    }
    return { success: false, message: 'LIVE mode not configured', mode: 'LIVE' };
  }

  async createSsid(branchId: number, ssidData: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const cloudAsId = `SSID-CAS-${Date.now()}`;
      this.logAction('cloud_as_ssid_create', branchId, { ssid: ssidData.ssid_name, cloud_as_id: cloudAsId });

      return {
        success: true,
        data: { cloud_as_ssid_id: cloudAsId },
        message: `SSID "${ssidData.ssid_name}" pushed to Cloud-AS (MOCK)`,
        cloud_as_id: cloudAsId,
        mode: 'MOCK'
      };
    }
    return { success: false, message: 'LIVE mode not configured', mode: 'LIVE' };
  }

  async joinSdwan(branchId: number, spokeConfig: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      this.db.prepare(`
        UPDATE sdwan_spokes SET tunnel_status = 'healthy', last_updated = ?, config_json = ?
        WHERE branch_id = ?
      `).run(new Date().toISOString(), JSON.stringify({ ...spokeConfig, joined_at: new Date().toISOString() }), branchId);

      this.logAction('cloud_as_sdwan_join', branchId, { config: spokeConfig });

      return {
        success: true,
        data: { tunnel_status: 'healthy', same_subnet: true },
        message: 'Spoke joined SD-WAN hub successfully (MOCK). POS/CCTV priority routing applied.',
        mode: 'MOCK'
      };
    }
    return { success: false, message: 'LIVE mode not configured', mode: 'LIVE' };
  }

  async getBranchHealth(branchId: number): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const metrics = this.db.prepare(`
        SELECT * FROM metrics_snapshots WHERE branch_id = ? ORDER BY snapshot_time DESC LIMIT 1
      `).get(branchId);

      return {
        success: true,
        data: metrics || { status: 'healthy', sdwan_uptime: 99.7 },
        message: 'Branch health retrieved (MOCK)',
        mode: 'MOCK'
      };
    }
    return { success: false, message: 'LIVE mode not configured', mode: 'LIVE' };
  }

  private logAction(action: string, branchId: number, details: any) {
    this.db.prepare(`
      INSERT INTO logs (action, entity_type, entity_id, details_json, created_at)
      VALUES (?, 'cloud_as', ?, ?, ?)
    `).run(action, branchId, JSON.stringify(details), new Date().toISOString());
  }
}

export const cloudAsService = new CloudAsService();
