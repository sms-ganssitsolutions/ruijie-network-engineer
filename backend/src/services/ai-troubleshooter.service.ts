import { getDb } from '../config/database.js';

export interface DiagnosticResult {
  category: string;
  likely_root_cause: string;
  confidence: 'high' | 'medium' | 'low';
  recommended_steps: string[];
  playbook_reference: string;
  cli_commands?: string[];
  one_click_actions?: Array<{ label: string; action: string; payload?: any }>;
}

/**
 * AI Troubleshooting Rule Engine
 * Deterministic rules derived directly from Ruijie Retail Security Playbook + SD-WAN troubleshooting flows.
 */
export function diagnose(category: string, symptoms: string, branchId?: number): DiagnosticResult {
  const db = getDb();
  const lowerSymptoms = symptoms.toLowerCase();

  if (category === 'POS' || lowerSymptoms.includes('pos') || lowerSymptoms.includes('payment')) {
    return {
      category: 'POS / Payment Systems',
      likely_root_cause: 'POS VLAN isolation drift or missing IP-MAC binding on terminal ports.',
      confidence: 'high',
      recommended_steps: [
        'Run POS VLAN Validator immediately.',
        'Verify VLAN 10 ACL only permits approved payment gateway IPs/ports.',
        'Enable IP-MAC binding + port security on all POS-connected switch ports.',
        'Check Cloud-AS template compliance for the branch.'
      ],
      playbook_reference: 'Retail Security Playbook §3.1 (POS & Payment Security)',
      cli_commands: [
        'display ip-mac binding',
        'display port-security interface',
        'display acl all'
      ],
      one_click_actions: [
        { label: 'Run POS Validator', action: 'validate_pos', payload: { branchId } },
        { label: 'Re-apply Standard Retail Template', action: 'apply_template', payload: { branchId } }
      ]
    };
  }

  if (category === 'CCTV' || lowerSymptoms.includes('cctv') || lowerSymptoms.includes('camera')) {
    return {
      category: 'CCTV / Loss Prevention',
      likely_root_cause: 'CCTV VLAN 40 not fully isolated or NVR reachability issue.',
      confidence: 'high',
      recommended_steps: [
        'Run CCTV VLAN Validator.',
        'Confirm no inter-VLAN routing exists for VLAN 40.',
        'Verify video streams are encrypted.',
        'Check for rogue AP interference on CCTV channels.'
      ],
      playbook_reference: 'Retail Security Playbook §3.3 (CCTV & Loss Prevention)',
      cli_commands: ['display vlan 40', 'ping nvr-ip -c 4'],
      one_click_actions: [
        { label: 'Run CCTV Validator', action: 'validate_cctv', payload: { branchId } }
      ]
    };
  }

  if (category === 'SD-WAN' || lowerSymptoms.includes('sd-wan') || lowerSymptoms.includes('tunnel')) {
    return {
      category: 'SD-WAN Tunnel',
      likely_root_cause: 'Tunnel flapping or asymmetric routing between spoke and hub.',
      confidence: 'medium',
      recommended_steps: [
        'Check SD-WAN tunnel health in Cloud-AS dashboard.',
        'Verify Same-Subnet SD-WAN configuration is consistent.',
        'Review traffic steering policy for POS/CCTV priority.',
        'Run "Simulate Health Update" and inspect latency/jitter trends.'
      ],
      playbook_reference: 'Enterprise SD-WAN Design + Retail Multi-Branch considerations',
      cli_commands: ['display sdwan tunnel', 'display sdwan policy'],
      one_click_actions: [
        { label: 'Refresh SD-WAN Health', action: 'refresh_sdwan', payload: { branchId } }
      ]
    };
  }

  // Default / Generic
  return {
    category: category || 'General',
    likely_root_cause: 'Configuration drift or template version mismatch detected in Cloud-AS.',
    confidence: 'medium',
    recommended_steps: [
      'Compare current branch configuration against Standard Retail Template v2.1.',
      'Run Cloud-AS compliance check.',
      'Review recent change logs for the branch.'
    ],
    playbook_reference: 'Ruijie Cloud-AS + Retail Security Playbook',
    one_click_actions: [
      { label: 'Re-apply Standard Retail Template', action: 'apply_template', payload: { branchId } }
    ]
  };
}
