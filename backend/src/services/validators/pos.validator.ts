import { getDb } from '../../config/database.js';

export interface ValidationCheck {
  name: string;
  status: 'pass' | 'warning' | 'fail';
  remediation: string;
  playbook_ref?: string;
}

export interface PosValidationResult {
  passed: boolean;
  score: number;
  checks: ValidationCheck[];
  overall_recommendation: string;
}

/**
 * POS VLAN Validator — enforces Ruijie Retail Security Playbook rules
 */
export function validatePos(branchId: number): PosValidationResult {
  const db = getDb();
  
  const checks: ValidationCheck[] = [];
  let score = 100;

  // Check 1: VLAN 10 exists
  const posVlan = db.prepare('SELECT * FROM vlans WHERE branch_id = ? AND vlan_id = 10').get(branchId);
  if (posVlan) {
    checks.push({
      name: 'POS VLAN 10 exists',
      status: 'pass',
      remediation: 'VLAN 10 is correctly configured.',
      playbook_ref: 'Retail Security Playbook §2'
    });
  } else {
    checks.push({
      name: 'POS VLAN 10 exists',
      status: 'fail',
      remediation: 'Create VLAN 10 immediately using Standard Retail Template.',
      playbook_ref: 'Retail Security Playbook §2'
    });
    score -= 30;
  }

  // Check 2: Strict ACL notes present
  if (posVlan && (posVlan as any).acl_notes?.includes('Strict ACL')) {
    checks.push({
      name: 'Strict ACL on POS VLAN',
      status: 'pass',
      remediation: 'ACL notes reference approved payment gateways only.',
      playbook_ref: 'Retail Security Playbook §3.1'
    });
  } else {
    checks.push({
      name: 'Strict ACL on POS VLAN',
      status: 'warning',
      remediation: 'Update ACL notes to explicitly limit traffic to approved payment processors.',
      playbook_ref: 'Retail Security Playbook §3.1'
    });
    score -= 15;
  }

  // Check 3: IP-MAC binding recommendation
  checks.push({
    name: 'IP-MAC Binding on POS ports',
    status: 'warning',
    remediation: 'Enable IP-MAC binding + port security on all switch ports connected to POS terminals.',
    playbook_ref: 'Retail Security Playbook §3 + §4'
  });
  score -= 10;

  const passed = score >= 70;
  return {
    passed,
    score: Math.max(0, score),
    checks,
    overall_recommendation: passed 
      ? 'POS network configuration meets core Retail Security Playbook requirements.'
      : 'Critical gaps found. Run "Apply Standard Retail Template" and enable IP-MAC binding on POS ports.'
  };
}
