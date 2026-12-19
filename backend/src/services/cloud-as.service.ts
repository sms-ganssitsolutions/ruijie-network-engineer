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
  private get db() {
    return getDb();
  }

  async onboardDevice(branchId: number, deviceData: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const cloudAsId = `CAS-${Date.now().toString(36).toUpperCase()}`;

      this.db.prepare(`
        UPDATE devices 
        SET cloud_as_device_id = ?, status = 'online', last_seen = ? 
        WHERE id = ? AND branch_id = ?
      `).run(cloudAsId, new Date().toISOString(), deviceData.device_id || 1, branchId);

      return {
        success: true,
        data: { cloud_as_id: cloudAsId },
        message: 'Device onboarded successfully (MOCK)',
        mode: 'MOCK'
      };
    }

    // Placeholder for future LIVE mode
    return {
      success: false,
      message: 'LIVE mode not implemented yet',
      mode: 'LIVE'
    };
  }

  async getDeviceStatus(cloudAsId: string): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      const device = this.db.prepare(`
        SELECT * FROM devices WHERE cloud_as_device_id = ?
      `).get(cloudAsId);

      return {
        success: true,
        data: device || null,
        message: device ? 'Device found' : 'Device not found',
        mode: 'MOCK'
      };
    }

    return {
      success: false,
      message: 'LIVE mode not implemented yet',
      mode: 'LIVE'
    };
  }

  async sendCommand(cloudAsId: string, command: string, _params?: any): Promise<CloudAsResponse> {
    if (CLOUD_AS_MODE === 'MOCK') {
      return {
        success: true,
        message: `Command "${command}" sent successfully (MOCK)`,
        mode: 'MOCK'
      };
    }

    return {
      success: false,
      message: 'LIVE mode not implemented yet',
      mode: 'LIVE'
    };
  }
}

// Export a singleton instance (recommended pattern)
export const cloudAsService = new CloudAsService();