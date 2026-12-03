import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  CalendarClock,
  Check,
  ExternalLink,
  KeyRound,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { PublishPack, ScheduleItem, ThemeId } from "../types";
import {
  RenderBridgeInfo,
  THEMES,
  TelemetryReport,
  WatchdogState,
  checkTelegramWebhook,
  clearServerLogs,
  deleteSchedule,
  fetchRenderStatus,
  fetchSchedules,
  fetchStatus,
  fetchTelemetryReport,
  fetchWatchdogState,
  generatePublishPack,
  registerTelegramWebhook,
  reviveWatchdogSubsystem,
  runRenderProbe,
  runSchedule,
  runWatchdogHeal,
  saveRenderBridgeConfig,
  saveSchedule,
  triggerFullStackSync,
} from "../lib/gateway";

export type StudioTabId = "connect" | "publish" | "cron" | "telemetry" | "telegram";

interface StudioModalProps {
  openTab: StudioTabId | null;
  onClose: () => void;
  baseUrl: string;
  token: string;
  onSaveConnection: (url: string, token: string) => void;
  theme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
}

export function StudioModal({
  openTab,
  onClose,
  baseUrl,
  token,
  onSaveConnection,
  theme,
  onSelectTheme,
}: StudioModalProps) {
  const [tab, setTab] = useState<StudioTabId>(openTab || "connect");
  const [draftUrl, setDraftUrl] = useState(baseUrl);
  const [draftTok, setDraftTok] = useState(token);
  const [statusMsg, setStatusMsg] = useState("");

  // Publish state
  const [chNum, setChNum] = useState("");
  const [chTitle, setChTitle] = useState("");
  const [chContent, setChContent] = useState("");
  const [pubPack, setPubPack] = useState<PublishPack | null>(null);
  const [pubLoading, setPubLoading] = useState(false);

  // Cron & Render state
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [scId, setScId] = useState("daily-novel");
  const [scType, setScType] = useState("novel_publish_prep");
  const [scTime, setScTime] = useState("12:00");
  const [scInput, setScInput] = useState("");
  const [rbInfo, setRbInfo] = useState<RenderBridgeInfo>({});
  const [rbUrl, setRbUrl] = useState("");
  const [rbKeepWarm, setRbKeepWarm] = useState(true);
  const [rbOffPipe, setRbOffPipe] = useState(true);
  const [rbOffAgent, setRbOffAgent] = useState(true);
  const [rbMsg, setRbMsg] = useState("");

  // Telegram & Telemetry state
  const [tgInfo, setTgInfo] = useState<string>("");
  const [telReport, setTelReport] = useState<TelemetryReport | null>(null);
  const [watchdog, setWatchdog] = useState<WatchdogState | null>(null);
  const [wdBusy, setWdBusy] = useState(false);
  const [logLevel, setLogLevel] = useState("all");
  const [logSource, setLogSource] = useState("all");
  const [logQuery, setLogQuery] = useState("");
  const [autoPoll, setAutoPoll] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const loadTelemetry = useCallback(() => {
    if (!token) return;
    fetchTelemetryReport(baseUrl, token, { level: logLevel, source: logSource, q: logQuery })
      .then(setTelReport)
      .catch((e) => setSyncMsg(`✗ ${(e as Error).message}`));
    fetchWatchdogState(baseUrl, token)
      .then(setWatchdog)
      .catch(() => {});
  }, [baseUrl, token, logLevel, logSource, logQuery]);

  useEffect(() => {
    if (openTab) setTab(openTab);
    setDraftUrl(baseUrl);
    setDraftTok(token);
  }, [openTab, baseUrl, token]);

  useEffect(() => {
    if (!openTab || !token) return;
    if (tab === "cron") {
      fetchSchedules(baseUrl, token).then(setSchedules).catch(() => {});
      fetchRenderStatus(baseUrl, token)
        .then((r) => {
          const rb = r.renderBridge || {};
          setRbInfo(rb);
          setRbUrl(rb.url || "");
          setRbKeepWarm(rb.keepWarm !== false);
          setRbOffPipe(rb.offloadDeepPipelines !== false);
          setRbOffAgent(rb.offloadDeepAgents !== false);
        })
        .catch(() => {});
    }
    if (tab === "telemetry") {
      loadTelemetry();
    }
    if (tab === "telegram") {
      checkTelegramWebhook(baseUrl, token)
        .then((j) => setTgInfo(JSON.stringify(j, null, 2)))
        .catch(() => {});
    }
  }, [openTab, tab, baseUrl, token, loadTelemetry]);

  useEffect(() => {
    if (!openTab || tab !== "telemetry" || !autoPoll || !token) return;
    const t = setInterval(loadTelemetry, 5000);
    return () => clearInterval(t);
  }, [openTab, tab, autoPoll, token, loadTelemetry]);

  if (!openTab) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4">
      <div
        className="w-full sm:max-w-3xl max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border flex flex-col overflow-hidden shadow-2xl"
        style={{ background: "var(--bg)", borderColor: "var(--border-strong)" }}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: "var(--border)", background: "var(--sidebar)" }}
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <span>Workspace &amp; Gateway Studio</span>
            <a
              href={`${baseUrl.replace(/\/+$/, "")}/dashboard`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border hover:opacity-85"
              style={{
                borderColor: "var(--border)",
                color: "var(--accent)",
                background: "var(--accent-soft)",
              }}
            >
              Full Studio <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            style={{ color: "var(--muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div
          className="flex gap-1.5 px-4 py-2.5 border-b overflow-x-auto no-scrollbar"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          {[
            { id: "connect", label: "Connect & Themes", icon: KeyRound },
            { id: "telemetry", label: "Telemetry & Logs", icon: Activity },
            { id: "publish", label: "Novel Publish", icon: BookOpen },
            { id: "cron", label: "Cron & Render", icon: CalendarClock },
            { id: "telegram", label: "Telegram Bot", icon: Send },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 border transition"
                style={{
                  background: active ? "var(--accent)" : "transparent",
                  color: active ? "var(--accent-ink)" : "var(--text-soft)",
                  borderColor: active ? "transparent" : "var(--border)",
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {tab === "connect" && (
            <>
              <div className="space-y-3">
                <h3 className="font-semibold">Cloudflare Worker Connection</h3>
                <div>
                  <label className="block text-xs mb-1" style={{ color: "var(--muted)" }}>
                    Gateway Base URL
                  </label>
                  <input
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                    placeholder="https://ai-gateway.shashikantkashyap900.workers.dev"
                    className="w-full px-3 py-2 rounded-xl border outline-none"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: "var(--muted)" }}>
                    Gateway Bearer Token (saved only in your browser)
                  </label>
                  <input
                    type="password"
                    value={draftTok}
                    onChange={(e) => setDraftTok(e.target.value)}
                    placeholder="Paste GATEWAY_TOKEN..."
                    className="w-full px-3 py-2 rounded-xl border outline-none"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      onSaveConnection(draftUrl.trim(), draftTok.trim());
                      setStatusMsg("Checking connection...");
                      try {
                        const st = await fetchStatus(draftUrl.trim(), draftTok.trim());
                        setStatusMsg(
                          `✓ Connected! Workers AI: ${String(
                            (st.bindings as { workersAI?: boolean })?.workersAI,
                          )}, Synced: ${String(
                            (st.autoUpdate as { syncedAt?: string })?.syncedAt || "ready",
                          )}`,
                        );
                      } catch (e) {
                        setStatusMsg(`✗ ${(e as Error).message}`);
                      }
                    }}
                    className="px-4 py-2 rounded-xl font-medium text-xs"
                    style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                  >
                    Save &amp; Test Connection
                  </button>
                </div>
                {statusMsg && (
                  <div
                    className="p-2.5 rounded-xl border text-xs"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    {statusMsg}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="font-semibold">Modern Themes</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {THEMES.map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTheme(t.id)}
                        className="flex items-center justify-between p-3 rounded-xl border text-left transition"
                        style={{
                          background: "var(--surface)",
                          borderColor: active ? "var(--accent)" : "var(--border)",
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-4 h-4 rounded-full border border-white/20"
                            style={{ background: t.dot }}
                          />
                          <div>
                            <div className="font-medium text-xs">{t.label}</div>
                            <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                              {t.desc}
                            </div>
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4" style={{ color: "var(--accent)" }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === "publish" && (
            <div className="space-y-3">
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Format &amp; polish chapters into ready-to-paste Royal Road HTML, ScribbleHub HTML,
                Inkstone plain text, and announcement teasers.
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={chNum}
                  onChange={(e) => setChNum(e.target.value)}
                  placeholder="Ch #"
                  className="w-24 px-3 py-2 rounded-xl border outline-none"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <input
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  placeholder="Chapter Title"
                  className="flex-1 px-3 py-2 rounded-xl border outline-none"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
              </div>
              <textarea
                rows={5}
                value={chContent}
                onChange={(e) => setChContent(e.target.value)}
                placeholder="Paste chapter draft here..."
                className="w-full px-3 py-2 rounded-xl border outline-none"
                style={{ background: "var(--surface)", borderColor: "var(--border)" }}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pubLoading || !chContent.trim()}
                  onClick={async () => {
                    setPubLoading(true);
                    try {
                      const p = await generatePublishPack(baseUrl, token, {
                        chapterNumber: Number(chNum) || null,
                        title: chTitle.trim() || "Untitled Chapter",
                        content: chContent.trim(),
                        notifyTelegram: true,
                      });
                      setPubPack(p);
                    } catch (e) {
                      setStatusMsg(`✗ ${(e as Error).message}`);
                    } finally {
                      setPubLoading(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl font-medium text-xs disabled:opacity-50"
                  style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                >
                  {pubLoading ? "Generating..." : "Generate Publish Pack"}
                </button>
                {pubPack?.royalRoadHtml && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(pubPack.royalRoadHtml || "")}
                    className="px-3 py-2 rounded-xl border text-xs"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    Copy Royal Road HTML
                  </button>
                )}
                {pubPack?.announcementPost && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(pubPack.announcementPost || "")}
                    className="px-3 py-2 rounded-xl border text-xs"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    Copy Teaser
                  </button>
                )}
              </div>
              {pubPack && (
                <pre
                  className="p-3 rounded-xl border text-xs overflow-auto max-h-60 whitespace-pre-wrap"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  {JSON.stringify(pubPack, null, 2)}
                </pre>
              )}
            </div>
          )}

          {tab === "cron" && (
            <div className="space-y-5">
              {/* Render Heavy-Task Bridge */}
              <div
                className="p-3.5 rounded-2xl border space-y-2.5"
                style={{ background: "var(--surface)", borderColor: "var(--border)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-xs">
                    Render.com Heavy-Task Bridge (Deep Agents, Pipelines &amp; Web Fetch)
                  </h4>
                  <span
                    className="text-[11px] px-2 py-0.5 rounded-full border"
                    style={{
                      borderColor: "var(--border)",
                      color: rbInfo.configured
                        ? rbInfo.warm
                          ? "var(--ok)"
                          : "var(--accent)"
                        : "var(--muted)",
                    }}
                  >
                    {rbInfo.configured
                      ? rbInfo.warm
                        ? `WARM (${rbInfo.lastLatencyMs ?? 0}ms)`
                        : "CONFIGURED"
                      : "NOT CONNECTED"}
                  </span>
                </div>
                <input
                  value={rbUrl}
                  onChange={(e) => setRbUrl(e.target.value)}
                  placeholder="https://ai-gateway-render.onrender.com"
                  className="w-full px-3 py-2 rounded-xl border outline-none text-xs"
                  style={{ background: "var(--bg)", borderColor: "var(--border)" }}
                />
                <div className="flex flex-wrap gap-3 text-[11.5px]" style={{ color: "var(--text-soft)" }}>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rbKeepWarm}
                      onChange={(e) => setRbKeepWarm(e.target.checked)}
                    />
                    Keep-Warm (10m cron)
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rbOffPipe}
                      onChange={(e) => setRbOffPipe(e.target.checked)}
                    />
                    Offload Pipelines
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rbOffAgent}
                      onChange={(e) => setRbOffAgent(e.target.checked)}
                    />
                    Offload Deep Agents
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setRbMsg("Saving Render Bridge URL...");
                      try {
                        await saveRenderBridgeConfig(baseUrl, token, {
                          url: rbUrl.trim(),
                          keepWarm: rbKeepWarm,
                          offloadDeepPipelines: rbOffPipe,
                          offloadDeepAgents: rbOffAgent,
                        });
                        const st = await fetchRenderStatus(baseUrl, token, true);
                        setRbInfo(st.renderBridge || {});
                        setRbMsg(
                          st.renderBridge?.warm
                            ? `✓ Connected & Warm (${st.renderBridge.lastLatencyMs}ms)`
                            : "✓ Saved to Gateway KV (waking/checking Render /health)",
                        );
                      } catch (e) {
                        setRbMsg(`✗ ${(e as Error).message}`);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl font-medium text-xs"
                    style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                  >
                    Connect Render URL
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setRbMsg("Pinging Render /health...");
                      const st = await fetchRenderStatus(baseUrl, token, true);
                      setRbInfo(st.renderBridge || {});
                      setRbMsg(JSON.stringify(st.renderBridge));
                    }}
                    className="px-3 py-1.5 rounded-xl border text-xs"
                    style={{ background: "var(--bg)", borderColor: "var(--border)" }}
                  >
                    Ping /health
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setRbMsg("Running 26-provider probe via Render...");
                      const pr = await runRenderProbe(baseUrl, token);
                      setRbMsg(
                        pr.ok
                          ? `✓ Probe OK via Render in ${pr.latencyMs}ms`
                          : `⚠ ${pr.reason || JSON.stringify(pr)}`,
                      );
                    }}
                    className="px-3 py-1.5 rounded-xl border text-xs"
                    style={{ background: "var(--bg)", borderColor: "var(--border)" }}
                  >
                    Run 26-Provider Probe
                  </button>
                </div>
                {rbMsg && (
                  <div className="text-[11px] break-all" style={{ color: "var(--muted)" }}>
                    {rbMsg}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={scId}
                  onChange={(e) => setScId(e.target.value)}
                  placeholder="Schedule ID"
                  className="px-3 py-2 rounded-xl border outline-none text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <select
                  value={scType}
                  onChange={(e) => setScType(e.target.value)}
                  className="px-3 py-2 rounded-xl border outline-none text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  <option value="novel_publish_prep">novel_publish_prep</option>
                  <option value="probe_all">probe_all</option>
                  <option value="pipeline">pipeline</option>
                  <option value="agent">agent</option>
                  <option value="evolve_cycle">evolve_cycle</option>
                </select>
                <input
                  value={scTime}
                  onChange={(e) => setScTime(e.target.value)}
                  placeholder="UTC HH:MM (e.g. 12:00)"
                  className="px-3 py-2 rounded-xl border outline-none text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={scInput}
                  onChange={(e) => setScInput(e.target.value)}
                  placeholder="Chapter prompt / task payload..."
                  className="flex-1 px-3 py-2 rounded-xl border outline-none text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveSchedule(baseUrl, token, {
                      id: scId.trim() || `job_${Date.now()}`,
                      name: scId.trim() || "Cron Job",
                      taskType: scType,
                      dailyUtcHHMM: scTime.trim() || undefined,
                      input: scInput.trim(),
                      enabled: true,
                      notifyTelegram: true,
                    });
                    setSchedules(await fetchSchedules(baseUrl, token));
                  }}
                  className="px-3.5 py-2 rounded-xl font-medium text-xs"
                  style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                >
                  Add Job
                </button>
              </div>
              <div className="space-y-2">
                {schedules.length === 0 && (
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    No active schedules loaded (connect Gateway Token first).
                  </div>
                )}
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {s.id} · <span style={{ color: "var(--accent)" }}>{s.taskType}</span>
                      </div>
                      <div style={{ color: "var(--muted)" }}>
                        {s.dailyUtcHHMM ? `Daily ${s.dailyUtcHHMM} UTC` : `Every ${s.intervalMinutes || 60}m`} ·{" "}
                        {s.lastStatus || "pending"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await runSchedule(baseUrl, token, s.id);
                          setSchedules(await fetchSchedules(baseUrl, token));
                        }}
                        className="p-1.5 rounded-lg border"
                        style={{ borderColor: "var(--border)" }}
                        title="Run now"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSchedule(baseUrl, token, s.id);
                          setSchedules(await fetchSchedules(baseUrl, token));
                        }}
                        className="p-1.5 rounded-lg border"
                        style={{ borderColor: "var(--border)" }}
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "telemetry" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  {
                    k: "Requests / OK",
                    v: `${telReport?.telemetry.totalRequests ?? 0} (${telReport?.telemetry.successRate ?? 100}%)`,
                  },
                  {
                    k: "Cache Hit Rate",
                    v: `${telReport?.telemetry.cacheHits ?? 0} (${telReport?.telemetry.cacheHitRate ?? 0}%)`,
                  },
                  {
                    k: "Workers AI Neurons",
                    v: `${telReport?.quota?.workersAiNeuronsToday ?? 0}/${telReport?.quota?.workersAiSoftCap ?? 8500}`,
                  },
                  {
                    k: "Render Companion",
                    v: telReport?.renderBridge?.configured
                      ? telReport.renderMetrics
                        ? `WARM (${telReport.renderMetrics.memoryMB ?? "-"}MB)`
                        : telReport.renderBridge.warm
                          ? `WARM (${telReport.renderBridge.lastLatencyMs ?? 0}ms)`
                          : "IDLE"
                      : "Edge Only",
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.k}
                    className="p-2.5 rounded-xl border"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                      {kpi.k}
                    </div>
                    <div className="font-semibold text-xs mt-0.5 truncate">{kpi.v}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setSyncMsg("Synchronizing catalog, KV & Render...");
                    try {
                      const r = await triggerFullStackSync(baseUrl, token);
                      setSyncMsg(
                        `✓ Synced at ${r.syncedAt?.slice(11, 19) || "now"} · Evo v${r.evolution?.epoch ?? "-"} · Render: ${r.render?.offloaded ? "reloaded" : r.render?.reason || "edge-only"}`,
                      );
                      loadTelemetry();
                    } catch (e) {
                      setSyncMsg(`✗ ${(e as Error).message}`);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium text-xs"
                  style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Full Stack
                </button>
                <button
                  type="button"
                  onClick={loadTelemetry}
                  className="px-3 py-1.5 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPoll((v) => !v)}
                  className="px-3 py-1.5 rounded-xl border text-xs"
                  style={{
                    background: autoPoll ? "var(--accent-soft)" : "var(--surface)",
                    borderColor: autoPoll ? "var(--accent)" : "var(--border)",
                    color: autoPoll ? "var(--accent)" : "var(--text-soft)",
                  }}
                >
                  {autoPoll ? "Live 5s: ON" : "Live 5s: OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(JSON.stringify(telReport, null, 2))}
                  className="px-3 py-1.5 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  Copy JSON
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await clearServerLogs(baseUrl, token);
                    loadTelemetry();
                  }}
                  className="px-3 py-1.5 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  Flush Logs
                </button>
              </div>

              {/* Isolated Subsystems Heartbeat + Watcher AI Self-Heal + arXiv/GitHub Auto-Evolve */}
              <div
                className="p-3 rounded-xl border space-y-2.5"
                style={{ background: "var(--surface)", borderColor: "var(--border)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" style={{ color: "var(--accent)" }} />
                    <span>Watcher AI &amp; Subsystem Heartbeats</span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      {watchdog?.autopilot ? "Full Autopilot" : "Manual"} · Rollbacks: {watchdog?.autoRollbackCount ?? 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={wdBusy}
                      onClick={async () => {
                        setWdBusy(true);
                        setSyncMsg("Running Watcher AI diagnosis & arXiv/GitHub scan...");
                        try {
                          const r = await runWatchdogHeal(baseUrl, token, { trigger: "web_ui", withAi: true, withResearch: true });
                          const acts = Array.isArray(r.actions) && r.actions.length ? r.actions.join(", ") : "steady";
                          setSyncMsg(`🛡 Watchdog (${r.durationMs ?? 0}ms): ${acts}`);
                          loadTelemetry();
                        } catch (e) {
                          setSyncMsg(`✗ ${(e as Error).message}`);
                        } finally {
                          setWdBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium disabled:opacity-60"
                      style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                    >
                      <ShieldCheck className="w-3 h-3" /> {wdBusy ? "Healing..." : "Heal + Evolve"}
                    </button>
                    <button
                      type="button"
                      disabled={wdBusy}
                      onClick={async () => {
                        setWdBusy(true);
                        try {
                          await reviveWatchdogSubsystem(baseUrl, token, { subsystem: "all" });
                          setSyncMsg("♻ All isolated subsystems revived.");
                          loadTelemetry();
                        } finally {
                          setWdBusy(false);
                        }
                      }}
                      className="px-2 py-1 rounded-lg border text-[11px]"
                      style={{ borderColor: "var(--border)" }}
                    >
                      Revive All
                    </button>
                    <button
                      type="button"
                      disabled={wdBusy}
                      onClick={async () => {
                        setWdBusy(true);
                        try {
                          const r = await reviveWatchdogSubsystem(baseUrl, token, { rollback: true });
                          setSyncMsg(r.rolledBack ? "↩ Rolled back to pre-heal checkpoint." : "No rollback checkpoint active.");
                          loadTelemetry();
                        } finally {
                          setWdBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px]"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <RotateCcw className="w-3 h-3" /> Rollback
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {Object.entries(watchdog?.subsystems || {}).map(([name, hb]) => (
                    <div
                      key={name}
                      className="px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]"
                      style={{ borderColor: "var(--border)", background: "var(--bg)" }}
                      title={hb.isolatedReason || hb.lastBeatAt || "idle"}
                    >
                      <span className="truncate font-mono">{name}</span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold shrink-0"
                        style={{
                          background:
                            hb.status === "isolated"
                              ? "rgba(239,68,68,.18)"
                              : hb.status === "degraded"
                                ? "rgba(245,158,11,.18)"
                                : "rgba(34,197,94,.16)",
                          color:
                            hb.status === "isolated"
                              ? "#f87171"
                              : hb.status === "degraded"
                                ? "#fbbf24"
                                : "#4ade80",
                        }}
                      >
                        {hb.status}
                      </span>
                    </div>
                  ))}
                </div>

                {watchdog?.lastDiagnosis && (
                  <div className="text-[11px]" style={{ color: "var(--text-soft)" }}>
                    <span className="font-semibold">Latest Diagnosis:</span> {watchdog.lastDiagnosis}
                  </div>
                )}

                {((watchdog?.latestResearch?.arxivPapers?.length || 0) > 0 ||
                  (watchdog?.latestResearch?.githubUpdates?.length || 0) > 0) && (
                  <div className="grid sm:grid-cols-2 gap-2 pt-1 border-t" style={{ borderColor: "var(--border)" }}>
                    <div className="space-y-1">
                      <div className="text-[10px] uppercase tracking-wide font-semibold" style={{ color: "var(--muted)" }}>
                        arXiv AI Channel
                      </div>
                      {(watchdog?.latestResearch?.arxivPapers || []).slice(0, 3).map((p, i) => (
                        <a
                          key={i}
                          href={p.url || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] truncate hover:underline"
                          style={{ color: "var(--text-soft)" }}
                          title={p.title}
                        >
                          • {p.title}
                        </a>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] uppercase tracking-wide font-semibold" style={{ color: "var(--muted)" }}>
                        GitHub MCP &amp; Model Feeds
                      </div>
                      {(watchdog?.latestResearch?.githubUpdates || []).slice(0, 3).map((g, i) => (
                        <a
                          key={i}
                          href={g.url || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] truncate hover:underline"
                          style={{ color: "var(--text-soft)" }}
                          title={`${g.repo}: ${g.message}`}
                        >
                          • [{g.repo.split("/")[1] || g.repo}] {g.message}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {syncMsg && (
                <div className="text-xs px-2.5 py-1.5 rounded-lg border" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                  {syncMsg}
                </div>
              )}

              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                <select
                  value={logLevel}
                  onChange={(e) => setLogLevel(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  <option value="all">All Levels</option>
                  <option value="error">Errors Only</option>
                  <option value="warn">Warnings</option>
                  <option value="info">Info</option>
                </select>
                <select
                  value={logSource}
                  onChange={(e) => setLogSource(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  <option value="all">All Sources</option>
                  <option value="edge">Edge</option>
                  <option value="render">Render</option>
                  <option value="cron">Cron</option>
                  <option value="telegram">Telegram</option>
                  <option value="sync">Sync</option>
                  <option value="watchdog">Watchdog</option>
                </select>
                <input
                  value={logQuery}
                  onChange={(e) => setLogQuery(e.target.value)}
                  placeholder="Filter logs by model, provider, error..."
                  className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border text-xs outline-none"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
              </div>

              {/* Unified Log Stream */}
              <div
                className="rounded-xl border divide-y max-h-72 overflow-y-auto font-mono text-[11.5px]"
                style={{ background: "var(--code-bg)", borderColor: "var(--border)", color: "#e6edf3" }}
              >
                {(!telReport?.debugLogs || telReport.debugLogs.length === 0) && (
                  <div className="p-3 opacity-60">No matching debug logs yet.</div>
                )}
                {(telReport?.debugLogs || []).map((log) => (
                  <div key={log.id} className="p-2.5 border-white/10 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="opacity-55">{(log.ts || "").slice(11, 19)}</span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold"
                        style={{
                          background:
                            log.level === "error"
                              ? "rgba(239,68,68,.22)"
                              : log.level === "warn"
                                ? "rgba(245,158,11,.22)"
                                : "rgba(34,197,94,.16)",
                          color:
                            log.level === "error"
                              ? "#fca5a5"
                              : log.level === "warn"
                                ? "#fcd34d"
                                : "#86efac",
                        }}
                      >
                        {log.level}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] uppercase">
                        {log.source}
                      </span>
                      <span className="opacity-85">
                        {log.group} · {log.provider}/{log.model}
                      </span>
                      {log.latencyMs != null && (
                        <span className="opacity-55 ml-auto">{log.latencyMs}ms</span>
                      )}
                    </div>
                    <div className="break-words">{log.message}</div>
                    {log.detail && (
                      <div className="text-[10.5px] opacity-65 break-all">{log.detail}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "telegram" && (
            <div className="space-y-3">
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Two-way Telegram bot runs directly on your Cloudflare Worker webhook. Supported
                commands: <code>/start</code>, <code>/model</code>, <code>/persona</code>,{" "}
                <code>/skill</code>, <code>/agent</code>, <code>/img</code>,{" "}
                <code>/publish</code>, <code>/cron</code>, <code>/status</code>,{" "}
                <code>/clear</code>, plus photos, voice notes, documents, and URLs.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const j = await registerTelegramWebhook(baseUrl, token);
                    setTgInfo(JSON.stringify(j, null, 2));
                  }}
                  className="px-3.5 py-2 rounded-xl font-medium text-xs"
                  style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                >
                  Activate / Refresh Webhook
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const j = await checkTelegramWebhook(baseUrl, token);
                    setTgInfo(JSON.stringify(j, null, 2));
                  }}
                  className="px-3.5 py-2 rounded-xl border text-xs"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  Check Status
                </button>
              </div>
              {tgInfo && (
                <pre
                  className="p-3 rounded-xl border text-xs overflow-auto max-h-56"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                >
                  {tgInfo}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
