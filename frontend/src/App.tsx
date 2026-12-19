import { useState, useEffect } from 'react'
import { TopologyVisualizer } from './components/TopologyVisualizer'
import toast from 'react-hot-toast'
import { apiFetch, login as apiLogin, logout as apiLogout, getStoredUser } from './lib/api'
import { 
  LayoutDashboard, Building2, Network, ShieldCheck, 
  Zap, MapPin, Settings, LogOut, User, AlertTriangle 
} from 'lucide-react'
import { Toaster } from 'react-hot-toast'

// Simple role-based demo state
type Role = 'admin' | 'engineer' | 'store_manager'
type User = { id: number; username: string; role: Role; full_name: string; branch_id?: number }

// =====================================================
// DYNAMIC BRANCHES PAGE COMPONENT (Fully functional)
// =====================================================
function DynamicBranchesPage({ onApplyTemplate, selectedBranch, setSelectedBranch }: any) {
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [handoverMarkdown, setHandoverMarkdown] = useState('');

  const fetchBranches = async () => {
    try {
      const res = await apiFetch('/api/v1/branches');
      const data = await res.json();
      setBranches(data);
    } catch (e) {
      console.error('Failed to fetch branches', e);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const applyTemplate = async (branchId: number, branchCode: string) => {
    setApplying(branchId);
    setResult(null);
    
    try {
      const res = await apiFetch(`/api/v1/branches/${branchId}/apply-standard-template`, {
        method: 'POST'
      });
      const data = await res.json();
      
      setResult({
        branchCode,
        ...data
      });
      
      // Refresh branches to show updated counts
      await fetchBranches();
      
      // Auto-show detail after success
      setTimeout(() => {
        fetchBranchDetail(branchId);
      }, 800);
      
    } catch (e) {
      alert('Failed to apply template. Is the backend running?');
    } finally {
      setApplying(null);
    }
  };

  const fetchBranchDetail = async (branchId: number) => {
    try {
      const res = await apiFetch(`/api/v1/branches/${branchId}`);
      const data = await res.json();
      setShowDetail(data);
    } catch (e) {
      console.error(e);
    }
  };

  const createNewBranch = async () => {
    const name = prompt('Branch Name (e.g. Eastside Plaza)') || 'New Retail Branch';
    const city = prompt('City') || 'Los Angeles';
    
    try {
      await apiFetch('/api/v1/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, city, address: 'Auto-generated' })
      });
      await fetchBranches();
      alert('New branch created. Apply the Standard Retail Template to generate VLANs/SSIDs.');
    } catch (e) {
      alert('Failed to create branch');
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold">Branch Management</h2>
          <p className="text-slate-400 text-sm">Retail franchise network configuration • Ruijie Retail Security Playbook aligned</p>
        </div>
        <button onClick={createNewBranch} className="btn-primary">+ New Branch</button>
      </div>

      {/* Success Result Banner */}
      {result && (
        <div className="mb-6 card p-5 border-l-4 border-emerald-500 bg-emerald-500/5">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-medium text-emerald-400">✓ Standard Retail Template Applied Successfully</div>
              <div className="text-sm text-slate-300 mt-1">
                {result.branchCode} • {result.vlansCreated} VLANs • {result.ssidsCreated} SSIDs • {result.devicesCreated} devices created
              </div>
              <div className="text-xs text-emerald-400/70 mt-1">{result.message}</div>
            </div>
            <button onClick={() => setResult(null)} className="text-slate-400 hover:text-white">×</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Branch Code</th>
              <th>Name</th>
              <th>Location</th>
              <th>VLANs</th>
              <th>SSIDs</th>
              <th>Devices</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {branches.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-slate-400">No branches yet. Create one and apply the template.</td></tr>
            )}
            {branches.map((b: any) => (
              <tr key={b.id} className="hover:bg-slate-900/50">
                <td className="font-mono font-medium text-ruijie-400">{b.branch_code}</td>
                <td className="font-medium">{b.name}</td>
                <td className="text-sm text-slate-400">{b.city || '—'}</td>
                <td><span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded">{b.vlan_count || 0}</span></td>
                <td><span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded">{b.ssid_count || 0}</span></td>
                <td><span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded">{b.device_count || 0}</span></td>
                <td className="text-right space-x-2">
                  <button 
                    onClick={() => applyTemplate(b.id, b.branch_code)}
                    disabled={applying === b.id}
                    className="text-xs btn-secondary px-3 py-1 disabled:opacity-50"
                  >
                    {applying === b.id ? 'Applying...' : 'Apply Standard Template'}
                  </button>
                  <button 
                    onClick={() => fetchBranchDetail(b.id)}
                    className="text-xs btn-primary px-3 py-1"
                  >
                    View Config
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-center text-xs text-slate-500 mt-4">
        "Apply Standard Template" generates the complete 6-VLAN + 6-SSID plan from the <strong>Ruijie Retail Security Playbook</strong> (POS VLAN 10 strict isolation, CCTV VLAN 40 complete isolation, etc.)
      </p>

      {/* Branch Detail Modal */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowDetail(null)}>
          <div className="card w-full max-w-5xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
              <div>
                <div className="font-mono text-ruijie-400 text-sm">{showDetail.branch?.branch_code}</div>
                <div className="text-xl font-semibold">{showDetail.branch?.name}</div>
              </div>
              <button onClick={() => setShowDetail(null)} className="text-2xl text-slate-400 hover:text-white">×</button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* VLANs */}
              <div>
                <div className="font-medium mb-3 flex items-center gap-2">
                  <span>VLAN Configuration</span>
                  <span className="text-xs bg-slate-800 px-2 py-0.5 rounded">{showDetail.vlans?.length || 0} VLANs</span>
                </div>
                <div className="space-y-2 text-sm">
                  {showDetail.vlans?.map((v: any) => (
                    <div key={v.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                      <div className="flex justify-between">
                        <div><span className="font-mono text-ruijie-400">VLAN {v.vlan_id}</span> — {v.name}</div>
                        <div className="text-xs text-slate-500">{v.ip_subnet}</div>
                      </div>
                      <div className="text-xs text-slate-400 mt-1 line-clamp-2">{v.acl_notes}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SSIDs */}
              <div>
                <div className="font-medium mb-3 flex items-center gap-2">
                  <span>SSID Configuration</span>
                  <span className="text-xs bg-slate-800 px-2 py-0.5 rounded">{showDetail.ssids?.length || 0} SSIDs</span>
                </div>
                <div className="space-y-2 text-sm">
                  {showDetail.ssids?.map((s: any) => (
                    <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                      <div className="font-medium">{s.ssid_name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">VLAN {s.vlan_id} • {s.auth_type}</div>
                      {s.client_isolation === 1 && <div className="text-[10px] text-amber-400 mt-1">Client Isolation Enabled</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Topology Visualizer */}
            <div className="px-6 pb-6">
              <TopologyVisualizer 
                branchCode={showDetail.branch?.branch_code} 
                vlans={showDetail.vlans} 
              />
            </div>

            {/* Handover Report Preview */}
            {handoverMarkdown && (
              <div className="px-6 pb-6">
                <div className="card p-5 border-l-4 border-ruijie-500">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-medium">Professional Handover Report</div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(handoverMarkdown);
                          alert('Markdown copied to clipboard!');
                        }}
                        className="text-xs btn-secondary px-3 py-1"
                      >
                        Copy Markdown
                      </button>
                      <button 
                        onClick={() => {
                          const blob = new Blob([handoverMarkdown], { type: 'text/markdown' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${showDetail.branch?.branch_code}-Handover-Report.md`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="text-xs btn-primary px-3 py-1"
                      >
                        Download .md
                      </button>
                      <button onClick={() => setHandoverMarkdown('')} className="text-xs text-slate-400 hover:text-white px-2">Close</button>
                    </div>
                  </div>
                  <pre className="bg-slate-950 p-4 rounded text-xs overflow-auto max-h-80 whitespace-pre-wrap border border-slate-800 font-mono text-slate-300">
                    {handoverMarkdown}
                  </pre>
                  <div className="text-[10px] text-slate-500 mt-2">This report follows the Ruijie Retail Security Playbook structure and is ready for client handover or internal documentation.</div>
                </div>
              </div>
            )}

            <div className="p-6 border-t border-slate-800 text-xs text-slate-500 flex justify-between items-center">
              <div>All configurations generated from Ruijie Retail Security Playbook standards.</div>
              <button onClick={() => setShowDetail(null)} className="btn-secondary text-xs">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================
// FULLY CONNECTED AI TROUBLESHOOTER COMPONENT
// =====================================================
function FunctionalAITroubleshooter() {
  const [category, setCategory] = useState('POS / Payment Systems');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<any>(null);
  const [actionResult, setActionResult] = useState<any>(null);

  const categories = [
    'POS / Payment Systems',
    'CCTV / Loss Prevention',
    'SD-WAN Tunnel Issues',
    'Guest Wi-Fi Performance',
    'Cloud-AS Alert Interpretation'
  ];

  const runDiagnosis = async () => {
    if (!symptoms.trim()) {
      toast.error('Please describe the symptoms');
      return;
    }

    setLoading(true);
    setDiagnosis(null);
    setActionResult(null);

    try {
      const res = await apiFetch('/api/v1/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          symptoms,
          branchId: 1 // Can be made dynamic later
        })
      });
      const data = await res.json();
      setDiagnosis(data);
      toast.success('Diagnosis complete');
    } catch (e) {
      toast.error('Failed to run diagnosis. Is backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickAction = async (action: string, payload: any) => {
    setActionResult(null);

    try {
      if (action === 'validate_pos' || action === 'validate_cctv') {
        const endpoint = action === 'validate_pos' ? '/validate-pos' : '/validate-cctv';
        const res = await apiFetch(`/api/v1/branches/1${endpoint}`, { method: 'POST' });
        const result = await res.json();
        setActionResult({ type: action, result });
        toast.success(`${action === 'validate_pos' ? 'POS' : 'CCTV'} validation complete`);
      } 
      else if (action === 'apply_template') {
        const res = await apiFetch(`/api/v1/branches/1/apply-standard-template`, { method: 'POST' });
        const result = await res.json();
        setActionResult({ type: 'apply_template', result });
        toast.success('Standard Retail Template re-applied successfully');
      } 
      else if (action === 'refresh_sdwan') {
        setActionResult({ type: 'refresh_sdwan', message: 'SD-WAN health refreshed (simulated)' });
        toast.success('SD-WAN tunnel health refreshed');
      }
    } catch (e) {
      toast.error('Action failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold tracking-tight">AI Troubleshooting Assistant</h2>
        <p className="text-slate-400 mt-2">Deterministic diagnostics powered by the Ruijie Retail Security Playbook</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-2 card p-6 h-fit">
          <div className="mb-5">
            <label className="text-sm text-slate-400 block mb-2">Issue Category</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)}
              className="input w-full"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="mb-5">
            <label className="text-sm text-slate-400 block mb-2">Symptoms / Observations</label>
            <textarea 
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="input w-full h-32" 
              placeholder="e.g. High latency on POS terminals in BR-003 after recent template change..."
            />
          </div>

          <button 
            onClick={runDiagnosis} 
            disabled={loading}
            className="btn-primary w-full py-3 text-base disabled:opacity-60"
          >
            {loading ? 'Analyzing...' : 'Run Diagnosis'}
          </button>

          <div className="mt-4 text-[10px] text-slate-500">
            All recommendations are traceable to specific sections of the Retail Security Playbook.
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-3">
          {!diagnosis && (
            <div className="card p-8 text-center h-full flex flex-col items-center justify-center">
              <AlertTriangle className="w-10 h-10 text-slate-600 mb-4" />
              <div className="text-lg text-slate-400">Run a diagnosis to see structured recommendations</div>
              <div className="text-sm text-slate-500 mt-2 max-w-xs">The AI engine uses deterministic rules from the official Ruijie playbooks.</div>
            </div>
          )}

          {diagnosis && (
            <div className="space-y-4">
              {/* Diagnosis Header */}
              <div className="card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm text-slate-400">Category</div>
                    <div className="font-semibold text-lg">{diagnosis.category}</div>
                  </div>
                  <div className={`px-3 py-1 rounded text-xs font-medium ${
                    diagnosis.confidence === 'high' ? 'bg-emerald-500/10 text-emerald-400' : 
                    'bg-amber-500/10 text-amber-400'
                  }`}>
                    {diagnosis.confidence?.toUpperCase()} CONFIDENCE
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-sm text-slate-400 mb-1">Likely Root Cause</div>
                  <div className="text-slate-200">{diagnosis.likely_root_cause}</div>
                </div>
              </div>

              {/* Recommended Steps */}
              <div className="card p-5">
                <div className="font-medium mb-3">Recommended Steps</div>
                <ol className="space-y-2 text-sm">
                  {diagnosis.recommended_steps?.map((step: string, idx: number) => (
                    <li key={idx} className="flex gap-3">
                      <span className="text-ruijie-400 font-mono text-xs mt-0.5">{(idx+1).toString().padStart(2, '0')}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Playbook Reference + CLI */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-5">
                  <div className="text-sm text-slate-400 mb-1">Playbook Reference</div>
                  <div className="text-sm font-medium text-emerald-400">{diagnosis.playbook_reference}</div>
                </div>

                {diagnosis.cli_commands && diagnosis.cli_commands.length > 0 && (
                  <div className="card p-5">
                    <div className="text-sm text-slate-400 mb-2">CLI Commands</div>
                    <div className="font-mono text-xs bg-slate-950 p-3 rounded border border-slate-800 text-slate-300">
                      {diagnosis.cli_commands.map((cmd: string, i: number) => (
                        <div key={i}>$ {cmd}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* One-Click Actions */}
              {diagnosis.one_click_actions && diagnosis.one_click_actions.length > 0 && (
                <div className="card p-5">
                  <div className="font-medium mb-3">One-Click Remediation</div>
                  <div className="flex flex-wrap gap-2">
                    {diagnosis.one_click_actions.map((actionItem: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => handleOneClickAction(actionItem.action, actionItem.payload)}
                        className="btn-secondary text-sm px-4 py-2"
                      >
                        {actionItem.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Result */}
              {actionResult && (
                <div className="card p-5 border-l-4 border-emerald-500 bg-emerald-500/5">
                  <div className="font-medium text-emerald-400 mb-2">Action Result</div>
                  <pre className="text-xs overflow-auto bg-slate-950 p-3 rounded">
                    {JSON.stringify(actionResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================================================
// VISUAL SD-WAN BUILDER COMPONENT
// =====================================================
function FunctionalSDWANBuilder() {
  const [spokes, setSpokes] = useState<any[]>([
    { id: 1, branch_code: 'BR-001', name: 'Downtown Flagship', status: 'healthy', latency: 12, jitter: 2, loss: 0.1 },
    { id: 2, branch_code: 'BR-002', name: 'Westfield Century City', status: 'healthy', latency: 15, jitter: 3, loss: 0.2 },
    { id: 3, branch_code: 'BR-003', name: 'South Coast Plaza', status: 'healthy', latency: 18, jitter: 2, loss: 0.1 },
    { id: 4, branch_code: 'BR-004', name: 'Stanford Shopping Center', status: 'degraded', latency: 48, jitter: 8, loss: 1.4 },
    { id: 5, branch_code: 'BR-005', name: 'Fashion Valley', status: 'healthy', latency: 22, jitter: 4, loss: 0.3 },
  ]);
  
  const [selectedSpoke, setSelectedSpoke] = useState<any>(null);
  const [policyApplied, setPolicyApplied] = useState<string | null>(null);

  const hub = { branch_code: 'BR-000', name: 'Franchise HQ (Hub)' };

  const getStatusColor = (status: string) => {
    if (status === 'healthy') return '#22c55e';
    if (status === 'degraded') return '#f59e0b';
    return '#ef4444';
  };

  const applyRoutingPolicy = (policy: string) => {
    setPolicyApplied(policy);
    
    // Simulate backend update + visual feedback
    setTimeout(() => {
      if (policy === 'pos_cctv_priority') {
        // Boost priority branches
        setSpokes(prev => prev.map(s => ({
          ...s,
          latency: s.branch_code === 'BR-004' ? 22 : Math.max(10, s.latency - 8),
          status: s.branch_code === 'BR-004' ? 'healthy' : s.status
        })));
        toast.success('POS & CCTV Priority Routing applied. Critical traffic now on lowest latency paths.');
      } 
      else if (policy === 'guest_local_breakout') {
        toast.success('Guest traffic configured for local internet breakout at spokes.');
      } 
      else if (policy === 'balanced') {
        setSpokes(prev => prev.map(s => ({ ...s, latency: 15 + Math.random() * 10 })));
        toast.success('Balanced routing policy applied across all tunnels.');
      }
      
      setTimeout(() => setPolicyApplied(null), 2500);
    }, 300);
  };

  const simulateHealthUpdate = () => {
    setSpokes(prev => prev.map(s => {
      if (s.branch_code === 'BR-004') {
        return { ...s, latency: Math.max(25, s.latency - 15), status: 'healthy', jitter: 4, loss: 0.4 };
      }
      return { ...s, latency: 12 + Math.floor(Math.random() * 8) };
    }));
    toast.success('SD-WAN tunnel health refreshed from Cloud-AS');
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">SD-WAN Hub-and-Spoke Builder</h2>
          <p className="text-slate-400 mt-1">Same-Subnet SD-WAN • Application-aware routing • Real-time tunnel health</p>
        </div>
        <button onClick={simulateHealthUpdate} className="btn-secondary">Refresh Tunnel Health</button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Visual Diagram */}
        <div className="xl:col-span-8 card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-medium">Live Topology • Hub & Spoke</div>
            <div className="flex gap-4 text-xs">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-400"></div> Healthy</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-400"></div> Degraded</div>
            </div>
          </div>

          <svg viewBox="0 0 1000 420" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
            {/* Hub - Center */}
            <g>
              <circle cx="500" cy="210" r="55" fill="#1e293b" stroke="#3b82f6" strokeWidth="3"/>
              <text x="500" y="200" textAnchor="middle" fill="#e0f2fe" fontSize="15" fontWeight="600">HQ Hub</text>
              <text x="500" y="218" textAnchor="middle" fill="#64748b" fontSize="11">BR-000</text>
              <circle cx="545" cy="185" r="7" fill="#22c55e"/>
            </g>

            {/* Spokes positioned around hub */}
            {spokes.map((spoke, index) => {
              const angle = (index * (360 / spokes.length) - 90) * (Math.PI / 180);
              const radius = 165;
              const x = 500 + radius * Math.cos(angle);
              const y = 210 + radius * Math.sin(angle);
              const color = getStatusColor(spoke.status);

              return (
                <g key={spoke.id} onClick={() => setSelectedSpoke(spoke)} className="cursor-pointer">
                  {/* Tunnel Line */}
                  <line 
                    x1="500" y1="210" 
                    x2={x} y2={y} 
                    stroke={color} 
                    strokeWidth={spoke.status === 'degraded' ? "4" : "3"} 
                    strokeOpacity={spoke.status === 'degraded' ? "0.9" : "0.7"}
                    className={spoke.status === 'degraded' ? "tunnel-line" : ""}
                  />
                  
                  {/* Spoke Node */}
                  <g>
                    <circle 
                      cx={x} cy={y} r="38" 
                      fill="#1e293b" 
                      stroke={color} 
                      strokeWidth={selectedSpoke?.id === spoke.id ? "4" : "2.5"}
                    />
                    <text x={x} y={y - 5} textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="600">{spoke.branch_code}</text>
                    <text x={x} y={y + 12} textAnchor="middle" fill="#64748b" fontSize="10">{spoke.name.split(' ')[0]}</text>
                    
                    {/* Status dot */}
                    <circle cx={x + 28} cy={y - 22} r="6" fill={color}/>
                  </g>
                </g>
              );
            })}

            {/* Legend */}
            <g transform="translate(40, 380)">
              <text x="0" y="0" fill="#64748b" fontSize="11">Tunnel Health:</text>
              {spokes.slice(0, 3).map((s, i) => (
                <g key={i} transform={`translate(${120 + i * 180}, 0)`}>
                  <circle cx="0" cy="-4" r="5" fill={getStatusColor(s.status)} />
                  <text x="12" y="0" fill="#94a3b8" fontSize="10">{s.branch_code} • {s.latency}ms</text>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Control Panel */}
        <div className="xl:col-span-4 space-y-4">
          <div className="card p-5">
            <div className="font-medium mb-4">Routing Policies</div>
            
            <div className="space-y-2">
              <button 
                onClick={() => applyRoutingPolicy('pos_cctv_priority')}
                className="w-full btn-primary text-left px-4 py-3 text-sm flex items-center gap-3"
              >
                <ShieldCheck className="w-4 h-4" /> Apply POS &amp; CCTV Priority
              </button>
              <button 
                onClick={() => applyRoutingPolicy('guest_local_breakout')}
                className="w-full btn-secondary text-left px-4 py-3 text-sm"
              >
                Enable Guest Local Breakout
              </button>
              <button 
                onClick={() => applyRoutingPolicy('balanced')}
                className="w-full btn-secondary text-left px-4 py-3 text-sm"
              >
                Balanced Performance / Cost
              </button>
            </div>

            {policyApplied && (
              <div className="mt-3 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded">
                Policy <strong>{policyApplied}</strong> applied successfully
              </div>
            )}
          </div>

          {/* Selected Spoke Details */}
          <div className="card p-5">
            <div className="font-medium mb-3">Spoke Details</div>
            {!selectedSpoke ? (
              <div className="text-sm text-slate-400">Click any spoke in the diagram to view details and apply targeted policies.</div>
            ) : (
              <div>
                <div className="font-mono text-ruijie-400 text-sm mb-1">{selectedSpoke.branch_code}</div>
                <div className="font-medium mb-4">{selectedSpoke.name}</div>
                
                <div className="grid grid-cols-3 gap-3 text-center mb-4">
                  <div>
                    <div className="text-xs text-slate-400">Latency</div>
                    <div className="text-2xl font-semibold tabular-nums">{selectedSpoke.latency}<span className="text-xs align-super">ms</span></div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Jitter</div>
                    <div className="text-2xl font-semibold tabular-nums">{selectedSpoke.jitter}<span className="text-xs align-super">ms</span></div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Loss</div>
                    <div className="text-2xl font-semibold tabular-nums">{selectedSpoke.loss}<span className="text-xs align-super">%</span></div>
                  </div>
                </div>

                <div className={`inline-block px-3 py-1 text-xs rounded mb-4 ${selectedSpoke.status === 'healthy' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                  {selectedSpoke.status.toUpperCase()}
                </div>

                <button 
                  onClick={() => applyRoutingPolicy('pos_cctv_priority')}
                  className="w-full btn-primary text-sm py-2"
                >
                  Prioritize Traffic from this Spoke
                </button>
              </div>
            )}
          </div>

          {/* Quick Health Summary */}
          <div className="card p-5 text-sm">
            <div className="font-medium mb-3">Franchise SD-WAN Health</div>
            <div className="space-y-2 text-xs">
              {spokes.map(s => (
                <div key={s.id} className="flex justify-between items-center py-1 border-b border-slate-800 last:border-0">
                  <div>{s.branch_code}</div>
                  <div className="font-mono text-right" style={{ color: getStatusColor(s.status) }}>
                    {s.latency}ms
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 text-xs text-slate-500 text-center">
        This visual builder simulates Same-Subnet SD-WAN behavior. In production it would sync directly with Ruijie Cloud-AS.
      </div>
    </div>
  );
}

function App() {
  const storedUser = getStoredUser()
  const [isLoggedIn, setIsLoggedIn] = useState(!!storedUser)
  const [user, setUser] = useState<User | null>(storedUser as User | null)
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'branches' | 'sdwan' | 'ai' | 'settings'>('dashboard')
  const [selectedBranch, setSelectedBranch] = useState<string>('BR-001')
  const [loggingIn, setLoggingIn] = useState<Role | null>(null)

  // If any API call returns 401, the session was cleared — drop to login.
  useEffect(() => {
    const onLogout = () => {
      setIsLoggedIn(false)
      setUser(null)
      setCurrentPage('dashboard')
    }
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  // Real login: each demo button maps to a seeded account and gets a JWT.
  const handleLogin = async (role: Role) => {
    const credentials: Record<Role, { username: string; password: string }> = {
      admin: { username: 'admin', password: 'admin123' },
      engineer: { username: 'engineer1', password: 'engineer123' },
      store_manager: { username: 'store001', password: 'store123' },
    }

    setLoggingIn(role)
    try {
      const loggedUser = await apiLogin(credentials[role].username, credentials[role].password)
      setUser(loggedUser as User)
      setIsLoggedIn(true)
      setCurrentPage('dashboard')
    } catch (e: any) {
      toast.error(e?.message || 'Login failed — is the backend running?')
    } finally {
      setLoggingIn(null)
    }
  }

  const handleLogout = () => {
    apiLogout()
    setIsLoggedIn(false)
    setUser(null)
    setCurrentPage('dashboard')
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-ruijie-500/10 rounded-2xl mb-4">
              <Network className="w-9 h-9 text-ruijie-400" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">Ruijie Retail</h1>
            <p className="text-slate-400 mt-2">Network Engineer Platform</p>
            <p className="text-xs text-slate-500 mt-1">Cloud-AS • SD-WAN • POS/CCTV Isolation • AI Diagnostics</p>
          </div>

          <div className="card p-8">
            <h2 className="text-xl font-medium mb-6 text-center">Sign in to continue</h2>
            
            <div className="space-y-3">
              <button
                onClick={() => handleLogin('admin')}
                disabled={loggingIn !== null}
                className="w-full btn-primary flex items-center justify-center gap-3 py-3 text-base disabled:opacity-60"
              >
                <User className="w-4 h-4" /> {loggingIn === 'admin' ? 'Signing in…' : <>Login as <strong>Admin (Franchise HQ)</strong></>}
              </button>
              <button
                onClick={() => handleLogin('engineer')}
                disabled={loggingIn !== null}
                className="w-full btn-secondary flex items-center justify-center gap-3 py-3 text-base disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" /> {loggingIn === 'engineer' ? 'Signing in…' : <>Login as <strong>Engineer (Deployment)</strong></>}
              </button>
              <button
                onClick={() => handleLogin('store_manager')}
                disabled={loggingIn !== null}
                className="w-full btn-secondary flex items-center justify-center gap-3 py-3 text-base disabled:opacity-60"
              >
                <Building2 className="w-4 h-4" /> {loggingIn === 'store_manager' ? 'Signing in…' : <>Login as <strong>Store Manager (Monitoring)</strong></>}
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-800 text-center">
              <p className="text-xs text-slate-500">
                Demo environment • All data is simulated<br />
                Built to Ruijie Retail Security Playbook standards
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'engineer', 'store_manager'] },
    { id: 'branches', label: 'Branches', icon: Building2, roles: ['admin', 'engineer'] },
    { id: 'sdwan', label: 'SD-WAN Builder', icon: Network, roles: ['admin', 'engineer'] },
    { id: 'ai', label: 'AI Troubleshooter', icon: AlertTriangle, roles: ['admin', 'engineer', 'store_manager'] },
    { id: 'settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  ].filter(item => item.roles.includes(user!.role))

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-ruijie-500 rounded-xl flex items-center justify-center">
              <Network className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold tracking-tight">Ruijie Retail</div>
              <div className="text-[10px] text-slate-500 -mt-0.5">NETWORK ENGINEER</div>
            </div>
          </div>
        </div>

        <div className="p-3 flex-1">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = currentPage === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id as any)}
                  className={`sidebar-link w-full text-left ${isActive ? 'active' : 'text-slate-400'}`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-xs font-medium">
              {user?.full_name.split(' ').map(n => n[0]).join('').slice(0,2)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user?.full_name}</div>
              <div className="text-xs text-slate-500 capitalize">{user?.role.replace('_', ' ')}</div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-slate-200 py-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="h-14 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <div className="text-sm text-slate-400">
              {currentPage === 'dashboard' && 'Franchise Overview'}
              {currentPage === 'branches' && 'Branch Management'}
              {currentPage === 'sdwan' && 'SD-WAN Hub & Spoke Builder'}
              {currentPage === 'ai' && 'AI Troubleshooting Assistant'}
              {currentPage === 'settings' && 'Platform Settings'}
            </div>
            {user?.role === 'store_manager' && (
              <div className="text-xs px-2.5 py-0.5 bg-amber-500/10 text-amber-400 rounded">Monitoring Only • {selectedBranch}</div>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-emerald-400">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" /> Cloud-AS Mock Active
            </div>
            <div className="text-slate-500">v1.0.0 • July 2026</div>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 p-6 overflow-auto">
          {currentPage === 'dashboard' && (
            <div className="max-w-7xl mx-auto">
              <div className="mb-8">
                <h1 className="text-3xl font-semibold tracking-tight">Good afternoon, {user?.full_name.split(' ')[0]}.</h1>
                <p className="text-slate-400 mt-1">Franchise network health is <span className="text-emerald-400 font-medium">92% healthy</span> across 8 branches.</p>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { label: 'Active Branches', value: '8/8', sub: 'All online', color: 'emerald' },
                  { label: 'SD-WAN Uptime', value: '99.4%', sub: '2 tunnels degraded', color: 'emerald' },
                  { label: 'Open Alerts', value: '7', sub: '3 high priority', color: 'amber' },
                  { label: 'Avg PoE Load', value: '61%', sub: 'Healthy across fleet', color: 'emerald' },
                ].map((kpi, i) => (
                  <div key={i} className="card p-5">
                    <div className="text-sm text-slate-400">{kpi.label}</div>
                    <div className="text-4xl font-semibold tracking-tighter mt-1">{kpi.value}</div>
                    <div className="text-xs text-slate-500 mt-1">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Branch Health */}
                <div className="lg:col-span-2 card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="font-medium">Branch Health Overview</div>
                    <button onClick={() => setCurrentPage('branches')} className="text-sm text-ruijie-400 hover:underline">View all branches →</button>
                  </div>
                  <div className="space-y-3">
                    {['BR-001 • Downtown Flagship', 'BR-002 • Westfield Mall', 'BR-003 • Northgate', 'BR-004 • South Plaza'].map((branch, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-950 rounded-lg border border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="font-mono text-sm text-slate-400">{branch.split(' • ')[0]}</div>
                          <div>{branch.split(' • ')[1]}</div>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <div className="status-badge status-healthy">Healthy</div>
                          <div className="text-slate-400 text-xs">SD-WAN 12ms • PoE 58%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="card p-6">
                  <div className="font-medium mb-4">Quick Actions</div>
                  <div className="space-y-2">
                    <button onClick={() => setCurrentPage('branches')} className="w-full btn-secondary text-left justify-start">+ Create New Branch</button>
                    <button onClick={() => setCurrentPage('sdwan')} className="w-full btn-secondary text-left justify-start">Open SD-WAN Builder</button>
                    <button onClick={() => setCurrentPage('ai')} className="w-full btn-secondary text-left justify-start">Launch AI Troubleshooter</button>
                    <button className="w-full btn-secondary text-left justify-start">Generate Franchise Handover Report</button>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-500">
                    All actions are fully audited and aligned with Ruijie Retail Security Playbook.
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentPage === 'branches' && (
            <DynamicBranchesPage 
              onApplyTemplate={async (branchId: number) => {
                // This will be handled inside the component
              }} 
              selectedBranch={selectedBranch}
              setSelectedBranch={setSelectedBranch}
            />
          )}

          {currentPage === 'sdwan' && (
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl font-semibold mb-2">SD-WAN Hub-and-Spoke Builder</h2>
              <p className="text-slate-400 mb-6">Same-Subnet SD-WAN • POS/CCTV Priority Routing • Guest Local Breakout</p>
              
              <div className="card p-8 text-center">
                <Network className="w-12 h-12 mx-auto text-slate-600 mb-4" />
                <div className="text-xl font-medium">Interactive SD-WAN Topology</div>
                <p className="text-slate-400 mt-2 max-w-md mx-auto">Full visual builder with tunnel health, automatic routing policy application, and Cloud-AS sync will be available in the next implementation phase.</p>
                <button className="mt-6 btn-primary">Simulate Add New Spoke (BR-009)</button>
              </div>
            </div>
          )}

          {currentPage === 'ai' && (
            <FunctionalAITroubleshooter />
          )}

          {currentPage === 'settings' && user?.role === 'admin' && (
            <div className="max-w-2xl mx-auto">
              <h2 className="text-2xl font-semibold mb-6">Platform Settings</h2>
              <div className="card p-6 space-y-6">
                <div>
                  <div className="font-medium mb-2">Cloud-AS Integration Mode</div>
                  <div className="flex gap-3">
                    <div className="px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-lg text-sm border border-emerald-500/30">MOCK (Active)</div>
                    <div className="px-4 py-2 bg-slate-800 rounded-lg text-sm border border-slate-700">LIVE (Requires credentials)</div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Mock mode fully simulates Cloud-AS responses and updates local database state. Perfect for offline deployments.</p>
                </div>
                <div className="pt-4 border-t border-slate-800">
                  <button className="btn-secondary">Manage Cloud-AS API Credentials</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
