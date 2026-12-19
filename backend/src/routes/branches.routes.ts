import { Router } from 'express';
import { getDb } from '../config/database.js';
import { applyStandardRetailTemplate } from '../services/branch.service.js';
import { validatePos } from '../services/validators/pos.validator.js';
import { validateCctv } from '../services/validators/cctv.validator.js';
import { cloudAsService } from '../services/cloud-as.service.js';
import { generateHandoverMarkdown } from '../services/handover.service.js';
import { requireRole } from '../middleware/auth.middleware.js';
import { redactSsids } from '../services/redaction.js';

const router = Router();

// Config-changing actions are limited to admins and engineers;
// store managers have read/monitor access only (router-level requireAuth).
const requireEngineer = requireRole('admin', 'engineer');

// GET all branches
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const branches = db.prepare(`
      SELECT b.*, 
             (SELECT COUNT(*) FROM devices WHERE branch_id = b.id) as device_count,
             (SELECT COUNT(*) FROM vlans WHERE branch_id = b.id) as vlan_count,
             (SELECT COUNT(*) FROM ssids WHERE branch_id = b.id) as ssid_count
      FROM branches b 
      ORDER BY b.branch_code
    `).all();
    res.json(branches);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET single branch with related data
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const branchId = parseInt(req.params.id);
    
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) return res.status(404).json({ error: 'Branch not found' });

    const vlans = db.prepare('SELECT * FROM vlans WHERE branch_id = ? ORDER BY vlan_id').all(branchId);
    const ssids = db.prepare('SELECT * FROM ssids WHERE branch_id = ? ORDER BY ssid_name').all(branchId);
    const devices = db.prepare('SELECT * FROM devices WHERE branch_id = ? ORDER BY device_type').all(branchId);
    const sdwan = db.prepare('SELECT * FROM sdwan_spokes WHERE branch_id = ?').get(branchId);

    // Wi-Fi pre-shared keys are only visible to admins and engineers.
    res.json({ branch, vlans, ssids: redactSsids(ssids as any[], req.user?.role), devices, sdwan });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST create new branch
router.post('/', requireEngineer, (req, res) => {
  try {
    const db = getDb();
    const { name, address, city, state, zip, notes } = req.body;

    const branchCode = `BR-${String(Date.now()).slice(-3).padStart(3, '0')}`;

    const result = db.prepare(`
      INSERT INTO branches (branch_code, name, address, city, state, zip, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(branchCode, name, address, city, state, zip, notes || '', req.user!.id);

    const newBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newBranch);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST Apply Standard Retail Template (THE KEY FEATURE)
router.post('/:id/apply-standard-template', requireEngineer, async (req, res) => {
  try {
    const branchId = parseInt(req.params.id);
    const result = await applyStandardRetailTemplate(branchId, req.user!.id);
    
    res.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET VLANs for a branch
router.get('/:id/vlans', (req, res) => {
  try {
    const db = getDb();
    const vlans = db.prepare('SELECT * FROM vlans WHERE branch_id = ? ORDER BY vlan_id').all(parseInt(req.params.id));
    res.json(vlans);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET SSIDs for a branch
router.get('/:id/ssids', (req, res) => {
  try {
    const db = getDb();
    const ssids = db.prepare('SELECT * FROM ssids WHERE branch_id = ? ORDER BY ssid_name').all(parseInt(req.params.id));
    // Wi-Fi pre-shared keys are only visible to admins and engineers.
    res.json(redactSsids(ssids as any[], req.user?.role));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POS Validator
router.post('/:id/validate-pos', (req, res) => {
  try {
    const result = validatePos(parseInt(req.params.id));
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// CCTV Validator
router.post('/:id/validate-cctv', (req, res) => {
  try {
    const result = validateCctv(parseInt(req.params.id));
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Cloud-AS onboard (example)
router.post('/:id/cloud-as/onboard', requireEngineer, async (req, res) => {
  try {
    const result = await cloudAsService.onboardDevice(parseInt(req.params.id), req.body);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Generate Professional Handover Report (Markdown)
router.get('/:id/handover', (req, res) => {
  try {
    const branchId = parseInt(req.params.id);
    const markdown = generateHandoverMarkdown(branchId);
    res.json({ markdown });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
