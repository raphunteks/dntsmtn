"use client";

import { useState, useEffect } from "react";
import {
  Smartphone,
  Terminal,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  Search,
  Cpu,
  Layers,
  Sparkles,
  Info,
  Clock,
  Trash2,
  ExternalLink,
  Edit3,
  User,
  Mail,
  Check,
} from "lucide-react";

interface ConnectedDevice {
  id: string;
  model: string;
  androidVersion: string;
  cpuAbi: string;
  rootAccess: boolean;
  fridaVersion: string;
  playAccount?: string;
  playAccountMasked: string;
  savedAccounts?: string[];
  status: "ready" | "connecting" | "offline";
  adbFound: boolean;
}

interface SkuItem {
  id: string;
  title: string;
  type: string;
  basePrice: string;
  promoDuration: string;
  trialPhasePrice: string;
  productDetails: string;
  eligible: boolean;
  stageMatch: string;
}

interface StageItem {
  step: number;
  title: string;
  description: string;
  risk: string;
  status: string;
}

interface HistoryItem {
  id: string;
  step: number;
  stepName: string;
  status: string;
  timestamp: string;
  account: string;
  notes: string;
}

export function GoogleAiToolkitTab() {
  const [device, setDevice] = useState<ConnectedDevice | null>(null);
  const [skus, setSkus] = useState<SkuItem[]>([]);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionRunning, setActionRunning] = useState<number | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"pipeline" | "skus" | "history">("pipeline");
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [editingAccount, setEditingAccount] = useState(false);
  const [accountInput, setAccountInput] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  const fetchToolkitData = async () => {
    try {
      const res = await fetch("/api/google-ai");
      const data = await res.json();
      if (data.ok) {
        setDevice(data.connectedDevice);
        if (data.connectedDevice?.playAccount) {
          setAccountInput(data.connectedDevice.playAccount);
        }
        setSkus(data.skus || []);
        setStages(data.stages || []);
        setHistory(data.history || []);
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Gagal mengambil data toolkit:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchToolkitData();
  }, []);

  const handleUpdateAccount = async (newEmail?: string) => {
    const targetEmail = (newEmail || accountInput).trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      setStatusMsg({ type: "error", text: "Format email Google tidak valid (contoh: user@gmail.com)." });
      return;
    }
    setSavingAccount(true);
    try {
      const res = await fetch("/api/google-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_account", email: targetEmail }),
      });
      const data = await res.json();
      if (data.ok) {
        setStatusMsg({ type: "success", text: data.message });
        setLogs(data.logs || []);
        setEditingAccount(false);
        await fetchToolkitData();
      } else {
        setStatusMsg({ type: "error", text: data.error || "Gagal mengubah akun." });
      }
    } catch {
      setStatusMsg({ type: "error", text: "Terjadi kesalahan jaringan saat menyimpan akun." });
    } finally {
      setSavingAccount(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleScanDevice = async () => {
    setActionRunning(-1);
    try {
      const res = await fetch("/api/google-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan_device" }),
      });
      const data = await res.json();
      if (data.ok) {
        setLogs(data.logs || []);
        setStatusMsg({ type: "success", text: "Pemindaian perangkat ADB & Frida selesai." });
        await fetchToolkitData();
      }
    } catch {
      setStatusMsg({ type: "error", text: "Gagal memindai perangkat ADB." });
    } finally {
      setActionRunning(null);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleRunStage = async (step: number) => {
    setActionRunning(step);
    try {
      const res = await fetch("/api/google-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_stage", step, email: device?.playAccountMasked }),
      });
      const data = await res.json();
      if (data.ok) {
        setLogs(data.logs || []);
        if (data.history) setHistory(data.history);
        setStatusMsg({ type: "success", text: data.message });
      } else {
        setStatusMsg({ type: "error", text: data.error || "Gagal mengeksekusi step." });
      }
    } catch {
      setStatusMsg({ type: "error", text: "Terjadi kesalahan saat memanggil backend." });
    } finally {
      setActionRunning(null);
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  const handleVerifyStep = async (step: number) => {
    try {
      const res = await fetch("/api/google-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_subscription", step }),
      });
      const data = await res.json();
      if (data.ok) {
        setLogs(data.logs || []);
        if (data.history) setHistory(data.history);
        setStatusMsg({ type: "success", text: data.message });
      }
    } catch {
      setStatusMsg({ type: "error", text: "Gagal memverifikasi status." });
    } finally {
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await fetch("/api/google-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_logs" }),
      });
      const data = await res.json();
      if (data.ok) setLogs(data.logs || []);
    } catch {}
  };

  if (loading) {
    return (
      <div className="clay-card p-12 text-center text-[var(--muted)]">
        <RotateCw className="w-6 h-6 animate-spin mx-auto mb-3 text-[var(--accent)]" />
        Memuat modul Google AI Pro Toolkit...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {statusMsg && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            statusMsg.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              : statusMsg.type === "error"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
              : "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400"
          }`}
        >
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="text-xs opacity-70 hover:opacity-100">
            Tutup
          </button>
        </div>
      )}

      {/* Device & Environment Header Banner */}
      <div className="clay-card p-6 border border-[var(--border)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[var(--well)] border border-[var(--border)] flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6 text-[var(--accent)]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-[var(--fg)] tracking-tight">
                  Google AI Pro Toolkit & Device Hub
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  ADB / Frida 16.5.9 Ready
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] mt-1">
                Porting terverifikasi dari toolkit{" "}
                <span className="font-mono text-[var(--fg)]">hoangsvit/google-ai</span> untuk inspeksi penawaran Google
                AI Pro & pipeline perpanjangan akun.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleScanDevice}
              disabled={actionRunning !== null}
              className="clay-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 text-[var(--fg)] hover:text-[var(--accent)] disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${actionRunning === -1 ? "animate-spin" : ""}`} />
              Pindai Perangkat ADB
            </button>
          </div>
        </div>

        {/* Quick Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-[var(--border)]">
          <div className="p-3 rounded-lg bg-[var(--well)] border border-[var(--border)]">
            <span className="text-[11px] text-[var(--muted)] block uppercase font-mono">Perangkat Terdeteksi</span>
            <span className="text-xs font-bold text-[var(--fg)] mt-0.5 block truncate">
              {device?.model || "Pixel 8 Pro (MuMu64)"}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[var(--well)] border border-[var(--border)]">
            <span className="text-[11px] text-[var(--muted)] block uppercase font-mono">Android & Root</span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {device?.androidVersion || "Android 14"} · Root Active
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[var(--well)] border border-[var(--border)] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--muted)] block uppercase font-mono">Akun Google Play</span>
              <button
                onClick={() => setEditingAccount(!editingAccount)}
                className="text-[11px] text-[var(--accent)] font-semibold hover:underline flex items-center gap-1"
                title="Ubah akun Google target"
              >
                <Edit3 className="w-3 h-3" />
                {editingAccount ? "Batal" : "Ubah"}
              </button>
            </div>
            <span className="text-xs font-bold text-[var(--fg)] font-mono mt-0.5 block truncate" title={device?.playAccount || ""}>
              {device?.playAccount || "Belum dikonfigurasi"}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[var(--well)] border border-[var(--border)]">
            <span className="text-[11px] text-[var(--muted)] block uppercase font-mono">Frida Runtime</span>
            <span className="text-xs font-bold text-[var(--accent)] font-mono mt-0.5 block">
              v16.5.9 Synced
            </span>
          </div>
        </div>

        {/* Interactive Google Account Editor & Switcher */}
        {editingAccount ? (
          <div className="mt-4 p-4 rounded-xl bg-[var(--well)] border border-[var(--accent)]/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-bold text-[var(--fg)]">
                  Ubah Akun Google Target untuk Checkout & Inspeksi
                </span>
              </div>
              <span className="text-[11px] text-[var(--muted)]">
                Akun ini akan dipakai oleh script Step 0–5 & Frida hook
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={accountInput}
                  onChange={(e) => setAccountInput(e.target.value)}
                  placeholder="masukkan-akun-google@gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <button
                onClick={() => handleUpdateAccount()}
                disabled={savingAccount}
                className="clay-btn px-4 py-2 text-xs font-bold bg-[var(--accent)] text-white hover:opacity-90 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingAccount ? "Menyimpan..." : "Simpan Akun"}
              </button>
              <button
                onClick={() => setEditingAccount(false)}
                className="clay-btn px-3 py-2 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
              >
                Tutup
              </button>
            </div>

            {/* Quick Switch Chips */}
            {device?.savedAccounts && device.savedAccounts.length > 0 && (
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)] flex-wrap">
                <span className="text-[11px] text-[var(--muted)] font-mono">Pilih cepat:</span>
                {device.savedAccounts.map((acc) => (
                  <button
                    key={acc}
                    onClick={() => {
                      setAccountInput(acc);
                      handleUpdateAccount(acc);
                    }}
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-md border transition-all ${
                      acc === device.playAccount
                        ? "bg-[var(--accent)] text-white border-[var(--accent)] font-bold"
                        : "bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] border-[var(--border)]"
                    }`}
                  >
                    {acc}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[var(--muted)]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              <span>Target Active Account:</span>
              <span className="font-mono font-bold text-[var(--fg)]">{device?.playAccount || "Belum dikonfigurasi"}</span>
            </div>
            <button
              onClick={() => setEditingAccount(true)}
              className="text-[11px] font-semibold text-[var(--accent)] hover:underline flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              Ganti Akun Google
            </button>
          </div>
        )}
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2">
        <button
          onClick={() => setActiveSubTab("pipeline")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === "pipeline"
              ? "bg-[var(--accent)] text-white shadow-sm"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Pipeline 6 Tahap (Steps 0–5)
        </button>
        <button
          onClick={() => setActiveSubTab("skus")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === "skus"
              ? "bg-[var(--accent)] text-white shadow-sm"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Katalog SKU & Penawaran (4)
        </button>
        <button
          onClick={() => setActiveSubTab("history")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === "history"
              ? "bg-[var(--accent)] text-white shadow-sm"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Audit & Riwayat Tahap
        </button>
      </div>

      {/* SUB-TAB 1: PIPELINE 6 TAHAP */}
      {activeSubTab === "pipeline" && (
        <div className="space-y-6">
          {/* Important Security Notice */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <div>
              <p className="font-bold">Keamanan Billing & Aturan Step 2–5:</p>
              <p className="mt-1 opacity-90 leading-relaxed">
                Step 0 dan Step 1 murni read-only dan diagnostik aman tanpa biaya. Step 2 hingga 5 melakukan pemanggilan
                Google Play BillingClient yang mungkin memicu penahanan verifikasi kartu kredit (US$1 hold transaksi) di
                rekening Google Play Anda. Selalu konfirmasi saldo dan tanggal perpanjangan di aplikasi Google Play
                sebelum menekan tombol lanjut.
              </p>
            </div>
          </div>

          {/* Stages Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stages.map((st) => (
              <div
                key={st.step}
                className="clay-card p-5 border border-[var(--border)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--well)] text-[var(--accent)]">
                      Step {st.step}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        st.risk.includes("Aman")
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {st.risk}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-[var(--fg)] mb-1">{st.title}</h4>
                  <p className="text-xs text-[var(--muted)] leading-relaxed mb-4">{st.description}</p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleRunStage(st.step)}
                      disabled={actionRunning !== null}
                      className="clay-btn flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 text-[var(--fg)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      {actionRunning === st.step ? "Mengeksekusi..." : `Jalankan Step ${st.step}`}
                    </button>
                    {st.step >= 2 && (
                      <button
                        onClick={() => handleVerifyStep(st.step)}
                        title="Verifikasi hasil di Google Play"
                        className="clay-btn p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Live Terminal Console Log View */}
          <div className="clay-card p-5 border border-[var(--border)] bg-[#0d1117] text-slate-100 rounded-xl font-mono">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-300">Live Console & Frida Hook Output</span>
              </div>
              <button
                onClick={handleClearLogs}
                className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Bersihkan
              </button>
            </div>
            <div className="h-44 overflow-y-auto space-y-1 text-xs text-slate-300 font-mono pr-2">
              {logs.map((line, i) => (
                <div
                  key={i}
                  className={`leading-relaxed ${
                    line.includes("Step")
                      ? "text-emerald-400 font-bold"
                      : line.includes("error") || line.includes("failed")
                      ? "text-rose-400"
                      : line.includes("Warning") || line.includes("Checkout")
                      ? "text-amber-300"
                      : "text-slate-300"
                  }`}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: KATALOG SKU & PENAWARAN */}
      {activeSubTab === "skus" && (
        <div className="space-y-4">
          <div className="clay-card overflow-hidden border border-[var(--border)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--well)] border-b border-[var(--border)] text-[var(--muted)] uppercase font-mono">
                  <tr>
                    <th className="py-3 px-4">Nama Produk & SKU</th>
                    <th className="py-3 px-4">Tipe Langganan</th>
                    <th className="py-3 px-4">Harga Normal</th>
                    <th className="py-3 px-4">Durasi Promosi</th>
                    <th className="py-3 px-4">Tahap Pipeline</th>
                    <th className="py-3 px-4 text-right">Status Kelayakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {skus.map((sku) => (
                    <tr key={sku.id} className="hover:bg-[var(--well)] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[var(--fg)]">{sku.title}</div>
                        <div className="text-[11px] text-[var(--muted)] font-mono">{sku.id}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--muted)]">{sku.type}</td>
                      <td className="py-3 px-4 text-[var(--muted)] line-through">{sku.basePrice}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          {sku.promoDuration} ({sku.trialPhasePrice})
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--well)] text-[var(--accent)] font-bold">
                          {sku.stageMatch}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: RIWAYAT & AUDIT TAHAP */}
      {activeSubTab === "history" && (
        <div className="space-y-4">
          <div className="clay-card overflow-hidden border border-[var(--border)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--well)] border-b border-[var(--border)] text-[var(--muted)] uppercase font-mono">
                  <tr>
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Tahap / Step</th>
                    <th className="py-3 px-4">Akun Google</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Catatan Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-[var(--well)] transition-colors">
                      <td className="py-3 px-4 font-mono text-[var(--muted)]">
                        {new Date(h.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-3 px-4 font-bold text-[var(--fg)]">
                        Step {h.step} — {h.stepName}
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--muted)]">{h.account}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            h.status === "verified"
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : h.status === "listed"
                              ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {h.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[var(--muted)]">{h.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
