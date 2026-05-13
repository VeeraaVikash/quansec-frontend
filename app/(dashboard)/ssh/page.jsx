'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAPI } from '@/lib/useAPI';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import PageHeader from '@/components/ui/PageHeader';
import LoadingState from '@/components/ui/LoadingState';
import { Terminal, Plus, Shield, Settings, FileCode } from 'lucide-react';

export default function SSHPage() {
  const { data: metrics, refetch: refetchMetrics } = useAPI(() => fetchSSH('/ssh/metrics'), 5000);
  const { data: hosts, loading, refetch: refetchHosts } = useAPI(() => fetchSSH('/ssh/hosts'), 5000);
  const { data: policies, refetch: refetchPolicies } = useAPI(() => fetchSSH('/ssh/policies'), 10000);
  const { data: audit } = useAPI(() => fetchSSH('/ssh/audit'), 8000);

  const [showAddHost, setShowAddHost] = useState(false);
  const [showAddPolicy, setShowAddPolicy] = useState(false);
  const [showConfig, setShowConfig] = useState(null);
  const [newHost, setNewHost] = useState({ hostname: '', ip_address: '' });
  const [newPolicy, setNewPolicy] = useState({
    name: '', kex_algorithms: ['sntrup761x25519-sha512', 'curve25519-sha256'],
    host_key_algorithms: ['ssh-ed25519'], cipher_algorithms: ['chacha20-poly1305@openssh.com'],
    mac_algorithms: ['hmac-sha2-256'], hybrid_mode: true, fail_closed: true,
  });

  if (loading && !hosts) return <LoadingState label="Loading SSH hosts..." />;
  const m = metrics || {};
  const sp = [2, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4];

  const stats = [
    { label: 'Total Hosts', value: m.total_hosts || 0, color: '#38bdf8', sparkData: sp },
    { label: 'Active', value: m.active_hosts || 0, color: '#22c55e', sparkData: sp },
    { label: 'No Policy', value: m.hosts_without_policy || 0, color: m.hosts_without_policy > 0 ? '#ef4444' : '#22c55e', sparkData: sp },
    { label: 'Policies', value: m.enabled_policies || 0, color: '#a78bfa', sparkData: sp },
  ];

  const addHost = async () => {
    if (!newHost.hostname) return;
    const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
    const h = { 'Content-Type': 'application/json' };
    const t = sessionStorage.getItem('pqc_token');
    if (t) h['Authorization'] = 'Bearer ' + t;
    await fetch(BASE + '/ssh/hosts', { method: 'POST', headers: h, body: JSON.stringify(newHost) });
    setNewHost({ hostname: '', ip_address: '' });
    setShowAddHost(false);
    refetchHosts(); refetchMetrics();
  };

  const addPolicy = async () => {
    if (!newPolicy.name) return;
    const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
    const h = { 'Content-Type': 'application/json' };
    const t = sessionStorage.getItem('pqc_token');
    if (t) h['Authorization'] = 'Bearer ' + t;
    await fetch(BASE + '/ssh/policies', { method: 'POST', headers: h, body: JSON.stringify(newPolicy) });
    setNewPolicy({ ...newPolicy, name: '' });
    setShowAddPolicy(false);
    refetchPolicies(); refetchMetrics();
  };

  const assignPolicy = async (hostId, policyId) => {
    const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
    const h = { 'Content-Type': 'application/json' };
    const t = sessionStorage.getItem('pqc_token');
    if (t) h['Authorization'] = 'Bearer ' + t;
    await fetch(BASE + '/ssh/hosts/' + hostId + '/assign-policy?policy_id=' + policyId, { method: 'POST', headers: h });
    refetchHosts(); refetchMetrics();
  };

  const loadConfig = async (policyId) => {
    const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
    const h = { 'Content-Type': 'application/json' };
    const t = sessionStorage.getItem('pqc_token');
    if (t) h['Authorization'] = 'Bearer ' + t;
    const r = await fetch(BASE + '/ssh/policies/' + policyId + '/render', { headers: h });
    if (r.ok) { const data = await r.json(); setShowConfig(data); }
  };

  const inp = 'w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-sky-500/50';

  return (<>
    <PageHeader title="SSH Integration" subtitle="Host inventory, policy management & config generation">
      <div className="flex items-center gap-2">
        <Badge variant="success">✓ Live DB</Badge>
        <button onClick={() => setShowAddHost(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[11px] font-semibold hover:bg-sky-500/20"><Plus size={12} />Add Host</button>
        <button onClick={() => setShowAddPolicy(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[11px] font-semibold hover:bg-violet-500/20"><Shield size={12} />New Policy</button>
      </div>
    </PageHeader>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">{stats.map((s, i) => <StatCard key={i} {...s} />)}</div>

    {/* Hosts Table */}
    <Card title={'SSH Hosts (' + ((hosts || []).length) + ')'}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800/40">
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">ID</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Hostname</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">IP</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Status</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Policy</th>
              <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Last Seen</th>
              <th className="text-right text-[10px] text-slate-500 uppercase py-2 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(hosts || []).map((h) => {
              const pol = (policies || []).find(p => p.id === h.policy_id);
              return (
                <tr key={h.id} className="border-b border-slate-800/20 hover:bg-slate-800/20">
                  <td className="py-2.5 px-2 text-[11px] text-slate-400">{h.id}</td>
                  <td className="py-2.5 px-2 font-mono text-[11px] text-white">{h.hostname}</td>
                  <td className="py-2.5 px-2 font-mono text-[11px] text-slate-400">{h.ip_address || '—'}</td>
                  <td className="py-2.5 px-2"><Badge variant={h.status === 'active' ? 'success' : h.status === 'unknown' ? 'default' : 'warning'}>{h.status}</Badge></td>
                  <td className="py-2.5 px-2">
                    {pol ? (
                      <span className="text-[11px] text-violet-400 font-mono">{pol.name}</span>
                    ) : (
                      <select onChange={e => { if (e.target.value) assignPolicy(h.id, e.target.value); }} className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-[10px] text-slate-400">
                        <option value="">Assign policy...</option>
                        {(policies || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-[11px] text-slate-500">{h.last_seen ? new Date(h.last_seen).toLocaleString() : '—'}</td>
                  <td className="py-2.5 px-2 text-right">
                    {h.policy_id && <button onClick={() => loadConfig(h.policy_id)} className="text-[10px] text-sky-400 hover:underline">View Config</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(!hosts || hosts.length === 0) && <p className="text-slate-500 text-sm py-4 text-center">No hosts. Add one above.</p>}
      </div>
    </Card>

    {/* Policies */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
      <Card title={'SSH Policies (' + ((policies || []).length) + ')'}>
        <div className="space-y-3 py-2">
          {(policies || []).map(p => (
            <div key={p.id} className="bg-slate-800/30 rounded-lg p-3 border border-slate-800/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-white">{p.name}</span>
                <div className="flex items-center gap-2">
                  <Badge variant={p.hybrid_mode ? 'info' : 'default'}>{p.hybrid_mode ? 'Hybrid' : 'PQC-Only'}</Badge>
                  <Badge variant={p.fail_closed ? 'warning' : 'success'}>{p.fail_closed ? 'Fail-Closed' : 'Fail-Open'}</Badge>
                  <button onClick={() => loadConfig(p.id)} className="text-[10px] text-sky-400 hover:underline flex items-center gap-1"><FileCode size={10} />Render</button>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-slate-500">KEX: <span className="text-emerald-400 font-mono">{(p.kex_algorithms || []).join(', ')}</span></div>
                <div className="text-[10px] text-slate-500">Ciphers: <span className="text-sky-400 font-mono">{(p.cipher_algorithms || []).join(', ')}</span></div>
                <div className="text-[10px] text-slate-500">Host Keys: <span className="text-violet-400 font-mono">{(p.host_key_algorithms || []).join(', ')}</span></div>
                <div className="text-[10px] text-slate-500">MACs: <span className="text-yellow-400 font-mono">{(p.mac_algorithms || []).join(', ')}</span></div>
              </div>
            </div>
          ))}
          {(!policies || policies.length === 0) && <p className="text-slate-500 text-sm text-center">No policies yet.</p>}
        </div>
      </Card>

      <Card title={'SSH Audit Log (' + ((audit || []).length) + ')'}>
        <div className="space-y-2 py-1 max-h-[300px] overflow-y-auto">
          {(audit || []).map((e, i) => (
            <div key={e.id || i} className="flex items-start gap-2 py-1.5 border-b border-slate-800/20 last:border-0">
              <Badge variant="info">{e.event_type}</Badge>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-slate-400">{JSON.stringify(e.details)}</div>
              </div>
              <span className="text-[10px] text-slate-600 whitespace-nowrap">{e.created_at ? new Date(e.created_at).toLocaleTimeString() : ''}</span>
            </div>
          ))}
          {(!audit || audit.length === 0) && <p className="text-slate-500 text-sm text-center py-4">No audit events yet.</p>}
        </div>
      </Card>
    </div>

    <div className="mt-2 text-[10px] text-slate-600 text-center">Data from SQLite · Preetha's SSH Backend merged · Refresh 5s</div>

    {/* Add Host Modal */}
    {showAddHost && (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddHost(false)}>
        <div className="bg-surface-raised border border-slate-800/60 rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold text-white mb-4">Add SSH Host</h3>
          <div className="space-y-3">
            <input value={newHost.hostname} onChange={e => setNewHost({ ...newHost, hostname: e.target.value })} placeholder="Hostname (e.g. ssh-gw-east.pqc-vault.io)" className={inp} />
            <input value={newHost.ip_address} onChange={e => setNewHost({ ...newHost, ip_address: e.target.value })} placeholder="IP Address (e.g. 10.0.1.50)" className={inp} />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setShowAddHost(false)} className="px-4 py-2 text-sm text-slate-400 hover:text-white">Cancel</button>
            <button onClick={addHost} className="px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-semibold hover:bg-sky-600">Add Host</button>
          </div>
        </div>
      </div>
    )}

    {/* Add Policy Modal */}
    {showAddPolicy && (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAddPolicy(false)}>
        <div className="bg-surface-raised border border-slate-800/60 rounded-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold text-white mb-4">Create SSH Policy</h3>
          <div className="space-y-3">
            <input value={newPolicy.name} onChange={e => setNewPolicy({ ...newPolicy, name: e.target.value })} placeholder="Policy name" className={inp} />
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Hybrid Mode</span>
              <button onClick={() => setNewPolicy({ ...newPolicy, hybrid_mode: !newPolicy.hybrid_mode })} className={'px-3 py-1 rounded-lg text-xs font-semibold ' + (newPolicy.hybrid_mode ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-700 text-slate-400')}>{newPolicy.hybrid_mode ? 'ON' : 'OFF'}</button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Fail Closed</span>
              <button onClick={() => setNewPolicy({ ...newPolicy, fail_closed: !newPolicy.fail_closed })} className={'px-3 py-1 rounded-lg text-xs font-semibold ' + (newPolicy.fail_closed ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400')}>{newPolicy.fail_closed ? 'CLOSED' : 'OPEN'}</button>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setShowAddPolicy(false)} className="px-4 py-2 text-sm text-slate-400 hover:text-white">Cancel</button>
            <button onClick={addPolicy} className="px-4 py-2 bg-violet-500 text-white rounded-lg text-sm font-semibold hover:bg-violet-600">Create Policy</button>
          </div>
        </div>
      </div>
    )}

    {/* Config Render Modal */}
    {showConfig && (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowConfig(null)}>
        <div className="bg-surface-raised border border-slate-800/60 rounded-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">sshd_config Snippet</h3>
            <div className="flex gap-2">
              <Badge variant={showConfig.hybrid_mode ? 'info' : 'default'}>{showConfig.hybrid_mode ? 'Hybrid' : 'PQC-Only'}</Badge>
              <button onClick={() => setShowConfig(null)} className="text-slate-500 hover:text-white text-xl">×</button>
            </div>
          </div>
          <pre className="bg-slate-900 rounded-lg p-4 text-[11px] font-mono text-emerald-400 overflow-x-auto">
            {Object.entries(showConfig.config_snippet?.sshd_config || {}).map(([k, v]) => `${k} ${v}`).join('\n')}
          </pre>
          <p className="mt-3 text-[10px] text-slate-500">Generated from policy ID {showConfig.policy_id} — ready to deploy to hosts.</p>
        </div>
      </div>
    )}
  </>);
}

// Helper — fetch from SSH endpoints
function fetchSSH(path) {
  const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
  const h = { 'Content-Type': 'application/json' };
  const t = typeof window !== 'undefined' ? sessionStorage.getItem('pqc_token') : null;
  if (t) h['Authorization'] = 'Bearer ' + t;
  return fetch(BASE + path, { cache: 'no-store', headers: h }).then(r => r.ok ? r.json() : null).catch(() => null);
}