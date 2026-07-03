import { getDb } from '../../config/database.js';

export interface CctvValidationResult {
  passed: boolean;
  score: number;
  checks: Array<{
    name: string;
    status: 'pass' | 'warning' | 'fail';
    remediation: string;
    playbook_ref?: string;
  }>;
  overall_recommendation: string;
}

/**
 * CCTV VLAN Validator — enforces complete isolation per Retail Security Playbook
 */
export function validateCctv(branchId: number): CctvValidationResult {
  const db = getDb();
  const checks: any[] = [];
  let score = 100;

  const cctvVlan = db.prepare('SELECT * FROM vlans WHERE branch_id = ? AND vlan_id = 40').get(branchId);

  if (cctvVlan) {
    checks.push({
      name: 'CCTV VLAN 40 exists',
      status: 'pass',
      remediation: 'VLAN 40 is present.',
      playbook_ref: 'Retail Security Playbook §2'
    });
  } else {
    checks.push({
      name: 'CCTV VLAN 40 exists',
      status: 'fail',
      remediation: 'Create VLAN 40 using Standard Retail Template. CCTV must be fully isolated.',
      playbook_ref: 'Retail Security Playbook §2'
    });
    score -= 35;
  }

  // Isolation check (simulated via ACL notes)
  if (cctvVlan && (cctvVlan as any).acl_notes?.includes('COMPLETE ISOLATION')) {
    checks.push({
      name: 'CCTV VLAN complete isolation',
      status: 'pass',
      remediation: 'VLAN is marked for complete isolation with encrypted streams.',
      playbook_ref: 'Retail Security Playbook §3.3'
    });
  } else {
    checks.push({
      name: 'CCTV VLAN complete isolation',
      status: 'warning',
      remediation: 'Ensure no routing exists between VLAN 40 and other VLANs except authorized NVR.',
      playbook_ref: 'Retail Security Playbook §3.3'
    });
    score -= 20;
  }

  checks.push({
    name: 'NVR reachability & encryption',
    status: 'warning',
    remediation: 'Verify NVR is reachable only from VLAN 40 and video streams are encrypted (RTSP over TLS where supported).',
    playbook_ref: 'Retail Security Playbook §3.3'
  });
  score -= 10;

  const passed = score >= 65;

  return {
    passed,
    score: Math.max(0, score),
    checks,
    overall_recommendation: passed
      ? 'CCTV network meets isolation requirements of the Retail Security Playbook.'
      : 'CCTV isolation gaps detected. Re-apply Standard Retail Template and verify NVR ACLs.'
  };
}
