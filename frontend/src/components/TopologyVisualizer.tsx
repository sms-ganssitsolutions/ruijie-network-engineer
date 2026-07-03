import React from 'react';

interface TopologyVisualizerProps {
  branchCode?: string;
  vlans?: any[];
}

/**
 * Professional SVG Network Topology Visualizer
 * Shows logical flow: Gateway → Core Switch → Access Switches → APs
 * Color coded by primary VLAN function (POS, Staff, Guest, CCTV, etc.)
 */
export function TopologyVisualizer({ branchCode = 'BR-XXX', vlans = [] }: TopologyVisualizerProps) {
  // Simple VLAN color mapping based on purpose
  const getVlanColor = (vlanId: number) => {
    if (vlanId === 10) return '#ef4444'; // POS - Red (critical)
    if (vlanId === 40) return '#8b5cf6'; // CCTV - Purple
    if (vlanId === 30) return '#22c55e'; // Guest - Green
    if (vlanId === 20) return '#3b82f6'; // Staff - Blue
    if (vlanId === 50) return '#f59e0b'; // IoT - Amber
    return '#64748b'; // Management - Slate
  };

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="font-medium">Logical Network Topology</div>
          <div className="text-xs text-slate-400">{branchCode} • Ruijie Retail Standard Architecture</div>
        </div>
        <div className="text-xs px-3 py-1 bg-slate-800 rounded">Live View</div>
      </div>

      <svg viewBox="0 0 900 320" className="w-full h-auto bg-slate-950 rounded-lg border border-slate-800">
        {/* Background grid */}
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="900" height="320" fill="url(#grid)" />

        {/* === Gateway (RG-EG) === */}
        <g>
          <rect x="40" y="120" width="120" height="70" rx="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="2"/>
          <text x="100" y="155" textAnchor="middle" fill="#e0f2fe" fontSize="13" fontWeight="600">RG-EG2100-P</text>
          <text x="100" y="172" textAnchor="middle" fill="#64748b" fontSize="10">Gateway / SD-WAN Hub</text>
          <circle cx="160" cy="155" r="6" fill="#22c55e"/>
        </g>

        {/* Connection line to Core Switch */}
        <line x1="160" y1="155" x2="240" y2="155" stroke="#475569" strokeWidth="3"/>
        <polygon points="235,150 245,155 235,160" fill="#475569"/>

        {/* === Core / Distribution Switch === */}
        <g>
          <rect x="250" y="115" width="140" height="80" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="2"/>
          <text x="320" y="150" textAnchor="middle" fill="#e0f2fe" fontSize="13" fontWeight="600">RG-S2910-24GT/PoE+</text>
          <text x="320" y="168" textAnchor="middle" fill="#64748b" fontSize="10">Core Switch • PoE+</text>
          <circle cx="370" cy="145" r="5" fill="#22c55e"/>
        </g>

        {/* Lines from Core to Access Switches */}
        <line x1="390" y1="155" x2="470" y2="100" stroke="#475569" strokeWidth="2"/>
        <line x1="390" y1="155" x2="470" y2="210" stroke="#475569" strokeWidth="2"/>

        {/* === Access Switch 1 (Left) === */}
        <g>
          <rect x="480" y="65" width="130" height="60" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5"/>
          <text x="545" y="95" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="500">Access Switch A</text>
          <text x="545" y="110" textAnchor="middle" fill="#64748b" fontSize="9">Floor 1 • PoE</text>
        </g>

        {/* === Access Switch 2 (Right) === */}
        <g>
          <rect x="480" y="180" width="130" height="60" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5"/>
          <text x="545" y="210" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="500">Access Switch B</text>
          <text x="545" y="225" textAnchor="middle" fill="#64748b" fontSize="9">Floor 2 • PoE</text>
        </g>

        {/* Lines from Access Switches to APs */}
        <line x1="610" y1="95" x2="680" y2="70" stroke="#475569" strokeWidth="1.5"/>
        <line x1="610" y1="95" x2="680" y2="120" stroke="#475569" strokeWidth="1.5"/>
        <line x1="610" y1="210" x2="680" y2="185" stroke="#475569" strokeWidth="1.5"/>
        <line x1="610" y1="210" x2="680" y2="235" stroke="#475569" strokeWidth="1.5"/>

        {/* === Access Points (colored by primary VLAN) === */}
        {/* AP 1 - POS/Staff heavy */}
        <g>
          <rect x="690" y="50" width="85" height="42" rx="5" fill="#1e293b" stroke={getVlanColor(10)} strokeWidth="2.5"/>
          <text x="732" y="72" textAnchor="middle" fill="#e0f2fe" fontSize="11">RAP2260 #1</text>
          <text x="732" y="85" textAnchor="middle" fill="#64748b" fontSize="9">POS + Staff</text>
        </g>

        {/* AP 2 - Guest + IoT */}
        <g>
          <rect x="690" y="105" width="85" height="42" rx="5" fill="#1e293b" stroke={getVlanColor(30)} strokeWidth="2.5"/>
          <text x="732" y="127" textAnchor="middle" fill="#e0f2fe" fontSize="11">RAP2260 #2</text>
          <text x="732" y="140" textAnchor="middle" fill="#64748b" fontSize="9">Guest + IoT</text>
        </g>

        {/* AP 3 - CCTV focused */}
        <g>
          <rect x="690" y="170" width="85" height="42" rx="5" fill="#1e293b" stroke={getVlanColor(40)} strokeWidth="2.5"/>
          <text x="732" y="192" textAnchor="middle" fill="#e0f2fe" fontSize="11">RAP2260 #3</text>
          <text x="732" y="205" textAnchor="middle" fill="#64748b" fontSize="9">CCTV Priority</text>
        </g>

        {/* AP 4 - General / Management */}
        <g>
          <rect x="690" y="225" width="85" height="42" rx="5" fill="#1e293b" stroke={getVlanColor(60)} strokeWidth="2.5"/>
          <text x="732" y="247" textAnchor="middle" fill="#e0f2fe" fontSize="11">RAP2260 #4</text>
          <text x="732" y="260" textAnchor="middle" fill="#64748b" fontSize="9">Management</text>
        </g>

        {/* Legend */}
        <g transform="translate(30, 280)">
          <text x="0" y="0" fill="#64748b" fontSize="10">VLAN Legend:</text>
          <rect x="85" y="-8" width="14" height="14" rx="2" fill="#ef4444"/><text x="103" y="3" fill="#94a3b8" fontSize="9">POS (10)</text>
          <rect x="155" y="-8" width="14" height="14" rx="2" fill="#8b5cf6"/><text x="173" y="3" fill="#94a3b8" fontSize="9">CCTV (40)</text>
          <rect x="225" y="-8" width="14" height="14" rx="2" fill="#22c55e"/><text x="243" y="3" fill="#94a3b8" fontSize="9">Guest (30)</text>
          <rect x="300" y="-8" width="14" height="14" rx="2" fill="#3b82f6"/><text x="318" y="3" fill="#94a3b8" fontSize="9">Staff (20)</text>
          <rect x="370" y="-8" width="14" height="14" rx="2" fill="#f59e0b"/><text x="388" y="3" fill="#94a3b8" fontSize="9">IoT (50)</text>
        </g>
      </svg>

      <div className="mt-3 text-xs text-slate-500 flex items-center gap-4">
        <div>● Online</div>
        <div className="text-emerald-400">● Healthy</div>
        <div>Color = Dominant VLAN on that AP</div>
      </div>
    </div>
  );
}
