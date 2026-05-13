'use client';
import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import { Shield, AlertTriangle, Zap, Lock, Unlock, Play, RotateCcw, Clock, CheckCircle, XCircle } from 'lucide-react';

const BASE = process.env.NEXT_PUBLIC_API_URL || '/backend';
function authHeaders() {
  const h = { 'Content-Type': 'application/json' };
  const t = typeof window !== 'undefined' ? sessionStorage.getItem('pqc_token') : null;
  if (t) h['Authorization'] = 'Bearer ' + t;
  return h;
}

function Timer({ running, seconds }) {
  return (
    <div className="flex items-center gap-2">
      <Clock size={14} className={running ? 'text-yellow-400 animate-pulse' : 'text-slate-500'} />
      <span className={'font-mono text-lg ' + (running ? 'text-yellow-400' : 'text-white')}>{seconds.toFixed(3)}s</span>
    </div>
  );
}

function AttackCard({ title, description, icon: Icon, color, status, children, onRun, running }) {
  const statusConfig = {
    idle: { badge: 'default', label: 'Ready', icon: Play },
    running: { badge: 'warning', label: 'Attacking...', icon: Zap },
    broken: { badge: 'critical', label: 'BROKEN', icon: Unlock },
    resistant: { badge: 'success', label: 'RESISTANT', icon: Shield },
    detected: { badge: 'warning', label: 'DETECTED', icon: AlertTriangle },
  };
  const sc = statusConfig[status] || statusConfig.idle;
  const StatusIcon = sc.icon;

  return (
    <div className="bg-surface-raised border border-slate-800/60 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-800/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: color + '15' }}>
              <Icon size={20} style={{ color }} />
            </div>
            <div>
              <div className="text-sm font-bold text-white">{title}</div>
              <div className="text-[11px] text-slate-500">{description}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={sc.badge}><StatusIcon size={10} className="inline mr-1" />{sc.label}</Badge>
            <button
              onClick={onRun}
              disabled={running}
              className={'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ' +
                (running ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 cursor-wait' :
                  'bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20')}
            >
              {running ? <><Zap size={12} className="animate-pulse" />Running...</> : <><Play size={12} />Run Attack</>}
            </button>
          </div>
        </div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export default function SecurityLabPage() {
  const [rsaResult, setRsaResult] = useState(null);
  const [rsaRunning, setRsaRunning] = useState(false);
  const [rsaBits, setRsaBits] = useState(256);
  const [rsaTimer, setRsaTimer] = useState(0);

  const [kyberResult, setKyberResult] = useState(null);
  const [kyberRunning, setKyberRunning] = useState(false);
  const [kyberTimer, setKyberTimer] = useState(0);

  const [downgradeResult, setDowngradeResult] = useState(null);
  const [downgradeRunning, setDowngradeRunning] = useState(false);

  const [comparison, setComparison] = useState(null);

  const rsaTimerRef = useRef(null);
  const kyberTimerRef = useRef(null);

  // Load comparison on mount
  useEffect(() => {
    fetch(BASE + '/attack/comparison', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setComparison(d); })
      .catch(() => {});
  }, []);

  // Timer effects
  useEffect(() => {
    if (rsaRunning) {
      const start = Date.now();
      rsaTimerRef.current = setInterval(() => setRsaTimer((Date.now() - start) / 1000), 50);
    } else {
      clearInterval(rsaTimerRef.current);
    }
    return () => clearInterval(rsaTimerRef.current);
  }, [rsaRunning]);

  useEffect(() => {
    if (kyberRunning) {
      const start = Date.now();
      kyberTimerRef.current = setInterval(() => setKyberTimer((Date.now() - start) / 1000), 50);
    } else {
      clearInterval(kyberTimerRef.current);
    }
    return () => clearInterval(kyberTimerRef.current);
  }, [kyberRunning]);

  const runRSA = async () => {
    setRsaRunning(true); setRsaResult(null); setRsaTimer(0);
    try {
      const r = await fetch(BASE + '/attack/rsa?bits=' + rsaBits, { method: 'POST', headers: authHeaders() });
      if (r.ok) setRsaResult(await r.json());
    } catch (e) { console.error(e); }
    setRsaRunning(false);
  };

  const runKyber = async () => {
    setKyberRunning(true); setKyberResult(null); setKyberTimer(0);
    try {
      const r = await fetch(BASE + '/attack/kyber', { method: 'POST', headers: authHeaders() });
      if (r.ok) setKyberResult(await r.json());
    } catch (e) { console.error(e); }
    setKyberRunning(false);
  };

  const runDowngrade = async () => {
    setDowngradeRunning(true); setDowngradeResult(null);
    try {
      const r = await fetch(BASE + '/attack/downgrade', { method: 'POST', headers: authHeaders() });
      if (r.ok) setDowngradeResult(await r.json());
    } catch (e) { console.error(e); }
    setDowngradeRunning(false);
  };

  const rsaStatus = rsaRunning ? 'running' : rsaResult?.status === 'BROKEN' ? 'broken' : 'idle';
  const kyberStatus = kyberRunning ? 'running' : kyberResult?.status === 'RESISTANT' ? 'resistant' : 'idle';
  const downgradeStatus = downgradeRunning ? 'running' : downgradeResult?.status === 'DETECTED' ? 'detected' : 'idle';

  return (<>
    <PageHeader title="Security Lab" subtitle="Live attack simulations — prove PQC resistance">
      <div className="flex items-center gap-2">
        <Badge variant="critical">⚡ Live Attacks</Badge>
        <button onClick={() => { setRsaResult(null); setKyberResult(null); setDowngradeResult(null); }} className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"><RotateCcw size={12} />Reset All</button>
      </div>
    </PageHeader>

    {/* Attack 1: RSA Factoring */}
    <div className="mb-6">
      <AttackCard
        title="Attack 1: RSA Key Factoring"
        description="Generate a real RSA key → factor the modulus → recover private key → prove decryption"
        icon={Unlock}
        color="#ef4444"
        status={rsaStatus}
        onRun={runRSA}
        running={rsaRunning}
      >
        <div className="flex items-center gap-3 mb-4">
          <span className="text-[11px] text-slate-400">Target:</span>
          {[64, 128, 256, 512].map(b => (
            <button key={b} onClick={() => setRsaBits(b)} className={'px-3 py-1 rounded-lg text-xs font-semibold border transition-all ' + (rsaBits === b ? 'bg-red-500/20 border-red-500/30 text-red-400' : 'border-slate-700 text-slate-500 hover:border-slate-600')}>RSA-{b}</button>
          ))}
          <Timer running={rsaRunning} seconds={rsaRunning ? rsaTimer : (rsaResult?.timing?.total_seconds || 0)} />
        </div>

        {rsaResult && rsaResult.status === 'BROKEN' && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <XCircle size={16} className="text-red-400" />
                <span className="text-sm font-bold text-red-400">RSA-{rsaResult.target_bits} BROKEN in {rsaResult.timing.total_seconds}s</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div className="text-slate-500 mb-1">Public Key (modulus n)</div>
                  <div className="font-mono text-white bg-slate-900 rounded p-2 break-all text-[10px]">{rsaResult.key.modulus_hex}</div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Recovered Factors</div>
                  <div className="font-mono text-red-400 bg-slate-900 rounded p-2 break-all text-[10px]">p = {rsaResult.recovered.factor_p}<br />q = {rsaResult.recovered.factor_q}</div>
                </div>
              </div>
              {rsaResult.decryption_proof && (
                <div className="mt-3 bg-slate-900 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 mb-1">Decryption Proof</div>
                  <div className="text-[11px] font-mono">
                    <span className="text-slate-400">Message: </span><span className="text-white">{rsaResult.decryption_proof.original_message}</span>
                    <span className="text-slate-600"> → encrypt → </span><span className="text-yellow-400">{String(rsaResult.decryption_proof.encrypted).slice(0, 20)}...</span>
                    <span className="text-slate-600"> → decrypt → </span><span className={rsaResult.decryption_proof.match ? 'text-red-400 font-bold' : 'text-white'}>{rsaResult.decryption_proof.decrypted}</span>
                    {rsaResult.decryption_proof.match && <span className="text-red-400 ml-2">✓ Decrypted! Key is fully compromised.</span>}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </AttackCard>
    </div>

    {/* Attack 2: Kyber Resistance */}
    <div className="mb-6">
      <AttackCard
        title="Attack 2: Lattice Attack on Kyber768"
        description="Attempt to solve SVP on Kyber768 lattice — proves quantum resistance"
        icon={Shield}
        color="#22c55e"
        status={kyberStatus}
        onRun={runKyber}
        running={kyberRunning}
      >
        <Timer running={kyberRunning} seconds={kyberRunning ? kyberTimer : (kyberResult?.attack_simulation?.time_spent_seconds || 0)} />

        {kyberResult && (
          <div className="mt-4 space-y-3 animate-fade-in">
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle size={16} className="text-emerald-400" />
                <span className="text-sm font-bold text-emerald-400">Kyber768 — RESISTANT</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div><div className="text-[10px] text-slate-500">Lattice Dim</div><div className="text-lg font-bold text-white">{kyberResult.lattice_parameters.lattice_dimension}</div></div>
                <div><div className="text-[10px] text-slate-500">NIST Level</div><div className="text-lg font-bold text-violet-400">{kyberResult.security_analysis.nist_level}</div></div>
                <div><div className="text-[10px] text-slate-500">Security Bits</div><div className="text-lg font-bold text-emerald-400">{kyberResult.security_analysis.security_bits}</div></div>
                <div><div className="text-[10px] text-slate-500">Vectors Tried</div><div className="text-lg font-bold text-yellow-400">{kyberResult.attack_simulation.vectors_attempted}</div></div>
              </div>
              <div className="mt-3 bg-slate-900 rounded-lg p-3">
                <div className="text-[10px] text-slate-500 mb-1">Estimated time to break</div>
                <div className="text-xl font-bold text-emerald-400">{kyberResult.attack_simulation.estimated_time_readable}</div>
                <div className="text-[10px] text-slate-500 mt-1">{kyberResult.comparison.ratio}</div>
              </div>
            </div>
          </div>
        )}
      </AttackCard>
    </div>

    {/* Attack 3: Downgrade */}
    <div className="mb-6">
      <AttackCard
        title="Attack 3: MITM Downgrade Attack"
        description="Attacker strips PQC algorithms from TLS ClientHello — tests fail-closed policy"
        icon={AlertTriangle}
        color="#f59e0b"
        status={downgradeStatus}
        onRun={runDowngrade}
        running={downgradeRunning}
      >
        {downgradeResult && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-yellow-400" />
                <span className="text-sm font-bold text-yellow-400">Downgrade Attack {downgradeResult.status}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] text-slate-500 mb-2">Original ClientHello</div>
                  <div className="bg-slate-900 rounded p-2 space-y-1">
                    {downgradeResult.original_client_hello.kex_algorithms.map((a, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={'w-1.5 h-1.5 rounded-full ' + (a.includes('mlkem') || a.includes('sntrup') ? 'bg-emerald-400' : 'bg-slate-500')} />
                        <span className="text-[10px] font-mono text-white">{a}</span>
                        {(a.includes('mlkem') || a.includes('sntrup')) && <Badge variant="success">PQC</Badge>}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-red-400 mb-2">After MITM (PQC stripped)</div>
                  <div className="bg-slate-900 rounded p-2 space-y-1">
                    {downgradeResult.modified_client_hello.kex_algorithms.map((a, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                        <span className="text-[10px] font-mono text-red-400">{a}</span>
                        <Badge variant="critical">Classical</Badge>
                      </div>
                    ))}
                    <div className="text-[10px] text-red-400 mt-2">⚠ PQC removed: {downgradeResult.detection.pqc_stripped.join(', ')}</div>
                  </div>
                </div>
              </div>
              <div className="mt-3 bg-slate-900 rounded-lg p-3">
                <div className="text-[11px]">
                  <span className="text-slate-400">Detection: </span><span className="text-yellow-400 font-bold">{downgradeResult.detection.detection_method}</span><br />
                  <span className="text-slate-400">Hash mismatch: </span><span className="text-white">{downgradeResult.detection.hash_mismatch ? 'Yes' : 'No'}</span><br />
                  <span className="text-slate-400">Action: </span><span className="text-red-400 font-bold">{downgradeResult.detection.action_taken}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </AttackCard>
    </div>

    {/* Comparison Table */}
    {comparison && (
      <Card title="Algorithm Security Comparison">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800/40">
                <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Algorithm</th>
                <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Type</th>
                <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Status</th>
                <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Time to Break</th>
                <th className="text-left text-[10px] text-slate-500 uppercase py-2 px-2">Quantum Safe</th>
              </tr>
            </thead>
            <tbody>
              {comparison.algorithms.map((a, i) => (
                <tr key={i} className="border-b border-slate-800/20">
                  <td className="py-2.5 px-2 font-mono text-[11px] text-white">{a.name}</td>
                  <td className="py-2.5 px-2 text-[11px] text-slate-400">{a.type}</td>
                  <td className="py-2.5 px-2">
                    <Badge variant={a.status === 'SECURE' ? 'success' : a.status === 'BROKEN' ? 'critical' : 'warning'}>{a.status}</Badge>
                  </td>
                  <td className="py-2.5 px-2 text-[11px] text-slate-300">{a.estimated_break_time}</td>
                  <td className="py-2.5 px-2">
                    {a.quantum_vulnerable
                      ? <span className="text-red-400 flex items-center gap-1 text-[10px]"><XCircle size={10} />Vulnerable</span>
                      : <span className="text-emerald-400 flex items-center gap-1 text-[10px]"><CheckCircle size={10} />Safe</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    )}

    <div className="mt-4 text-[10px] text-slate-600 text-center">
      All attacks use real cryptographic operations · RSA factoring uses Pollard's rho algorithm · Logged in Audit Trail
    </div>
  </>);
}
