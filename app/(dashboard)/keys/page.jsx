'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAPI } from '@/lib/useAPI';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import PageHeader from '@/components/ui/PageHeader';
import LoadingState from '@/components/ui/LoadingState';
import { RotateCcw, Shield, AlertTriangle } from 'lucide-react';

const LEVEL_COLORS = {
  0: '#ef4444',
  1: '#f59e0b',
  3: '#22c55e',
  5: '#a78bfa',
};

function StrengthBar({ level, bits }) {
  const pct = level === 5 ? 100 : level === 3 ? 70 : level === 1 ? 40 : 15;
  const color = LEVEL_COLORS[level] || '#ef4444';
  return (
    <div className="w-full">
      <div className="flex justify-between mb-1">
        <span className="text-[9px] font-semibold" style={{ color }}>NIST Level {level}</span>
        <span className="text-[9px] text-slate-500">{bits}-bit</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: pct + '%', background: color }} />
      </div>
    </div>
  );
}

function KeyDetailModal({ k, onClose }) {
  if (!k) return null;
  const s = k.strength || {};
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-raised border border-slate-800/60 rounded-xl p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-lg font-bold text-white font-mono">{k.id}</div>
            <div className="text-sm text-slate-400">{k.algorithm} — {k.usage}</div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white text-xl">×</button>
        </div>

        <StrengthBar level={s.nist_level || 0} bits={s.security_bits || 0} />

        <div className="mt-4 space-y-2">
          <div className="flex justify-between"><span className="text-sm text-slate-400">Standard</span><span className="text-sm text-white font-mono">{s.standard || 'N/A'}</span></div>
          <div className="flex justify-between"><span className="text-sm text-slate-400">Category</span><Badge variant="info">{s.category || k.type}</Badge></div>
          <div className="flex justify-between"><span className="text-sm text-slate-400">Quantum Safe</span>{s.quantum_safe ? <Badge variant="success">Yes</Badge> : <Badge variant="critical">No — Vulnerable</Badge>}</div>
          {s.public_key_bytes && <div className="flex justify-between"><span className="text-sm text-slate-400">Public Key Size</span><span className="text-sm text-white font-mono">{s.public_key_bytes} bytes</span></div>}
          {s.ciphertext_bytes && <div className="flex justify-between"><span className="text-sm text-slate-400">Ciphertext Size</span><span className="text-sm text-white font-mono">{s.ciphertext_bytes} bytes</span></div>}
          {s.signature_bytes && <div className="flex justify-between"><span className="text-sm text-slate-400">Signature Size</span><span className="text-sm text-white font-mono">{s.signature_bytes} bytes</span></div>}
          {s.shared_secret_bytes > 0 && <div className="flex justify-between"><span className="text-sm text-slate-400">Shared Secret</span><span className="text-sm text-white font-mono">{s.shared_secret_bytes} bytes</span></div>}
          <div className="flex justify-between"><span className="text-sm text-slate-400">Status</span><Badge variant={k.status === 'active' ? 'success' : k.status === 'warning' ? 'warning' : 'critical'}>{k.status}</Badge></div>
          <div className="flex justify-between"><span className="text-sm text-slate-400">Rotations</span><span className="text-sm text-white">{k.rotations}</span></div>
          <div className="flex justify-between"><span className="text-sm text-slate-400">Expires</span><span className="text-sm text-white">{k.expires || 'N/A'}</span></div>
        </div>

        {s.description && <p className="mt-4 text-[11px] text-slate-500 italic">{s.description}</p>}
      </div>
    </div>
  );
}

export default function KeysPage() {
  const { data: metrics } = useAPI(api.getKeyMetrics, 10000);
  const { data: keys, loading, refetch } = useAPI(api.getKeys, 10000);
  const [selected, setSelected] = useState(null);

  if (loading && !metrics) return <LoadingState label="Loading key vault..." />;
  const m = metrics || {};
  const sp = [30, 31, 32, 33, 34, 34, 34, 34, 34, 34, 34, 34];
  const stats = [
    { label: 'Total Keys', value: m.total_keys || 0, color: '#e2e8f0', sparkData: sp },
    { label: 'PQC Keys', value: m.pqc_keys || 0, color: '#a78bfa', sparkData: sp },
    { label: 'Classical', value: m.classical_keys || 0, color: '#fbbf24', sparkData: sp },
    { label: 'Expiring Soon', value: m.expiring_soon || 0, color: '#ef4444', sparkData: sp },
  ];

  const handleRotate = async (keyId) => { await api.rotateKey(keyId); refetch(); };

  return (<>
    <PageHeader title="Key Vault" subtitle="PQC key lifecycle — real NIST strength data" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">{stats.map((s, i) => <StatCard key={i} {...s} />)}</div>

    <Card title={'Keys (' + ((keys || []).length) + ')'}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800/40">
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Key ID</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Algorithm</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Strength</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Quantum Safe</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Usage</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Status</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Rotations</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Expires</th>
              <th className="text-right text-[10px] text-slate-500 uppercase py-2 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(keys || []).map((k, i) => {
              const s = k.strength || {};
              const lvlColor = LEVEL_COLORS[s.nist_level] || '#ef4444';
              return (
                <tr key={k.id || i} className="border-b border-slate-800/20 hover:bg-slate-800/20 cursor-pointer" onClick={() => setSelected(k)}>
                  <td className="py-2.5 px-2 font-mono text-[11px] text-white">{k.id}</td>
                  <td className="py-2.5 px-2 font-mono text-[11px] text-violet-400">{k.algorithm}</td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: (s.nist_level === 5 ? 100 : s.nist_level === 3 ? 70 : s.nist_level === 1 ? 40 : 15) + '%', background: lvlColor }} />
                      </div>
                      <span className="text-[10px] font-semibold" style={{ color: lvlColor }}>L{s.nist_level} · {s.security_bits || 0}b</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2">
                    {s.quantum_safe ? (
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400"><Shield size={10} />Safe</span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-red-400"><AlertTriangle size={10} />Vulnerable</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-[11px] text-slate-400">{k.usage}</td>
                  <td className="py-2.5 px-2"><Badge variant={k.status === 'active' ? 'success' : k.status === 'warning' ? 'warning' : 'critical'}>{k.status}</Badge></td>
                  <td className="py-2.5 px-2 text-[11px] text-white">{k.rotations}</td>
                  <td className="py-2.5 px-2 text-[11px] text-slate-400">{k.expires || 'N/A'}</td>
                  <td className="py-2.5 px-2 text-right">
                    <button onClick={(e) => { e.stopPropagation(); handleRotate(k.id); }} className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-sky-400 hover:bg-sky-500/10 border border-sky-500/20 ml-auto" title="Rotate key">
                      <RotateCcw size={10} />Rotate
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(!keys || keys.length === 0) && <p className="text-slate-500 text-sm py-4 text-center">No keys. Backend will seed on startup.</p>}
      </div>
    </Card>

    <div className="mt-2 text-[10px] text-slate-600 text-center">Strength data from NIST FIPS 203/204/205 · Keys from SQLite · Refresh 10s</div>

    {selected && <KeyDetailModal k={selected} onClose={() => setSelected(null)} />}
  </>);
}