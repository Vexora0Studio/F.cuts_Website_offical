import React, { useEffect, useState } from 'react';
import { Bot, ShieldAlert, Zap } from 'lucide-react';
import { AIConfigRecord, AILogRecord, formatTimestamp } from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';
import { Language } from '../../types';
import { AdminCard, StatusTag, inputClass, labelClass } from '../components/AdminUI';
import { logAIInvocation, logAuditEvent, saveAIConfig } from '../../services/firestoreService';

interface AICommandViewProps {
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  canManage: boolean;
  canRun: boolean;
  aiConfigs: AIConfigRecord[];
  aiLogs: AILogRecord[];
}

export default function AICommandView({
  lang,
  t,
  actorId,
  actorEmail,
  actorRole,
  canManage,
  canRun,
  aiConfigs,
  aiLogs,
}: AICommandViewProps) {
  const primary = aiConfigs[0];
  const [providerName, setProviderName] = useState(primary?.providerName || 'Google Gemini (Backend Proxy)');
  const [modelId, setModelId] = useState(primary?.modelId || 'gemini-2.5-flash');
  const [enabled, setEnabled] = useState(primary?.enabled || false);
  const [monthlyTokenLimit, setMonthlyTokenLimit] = useState(primary?.monthlyTokenLimit ?? 1000000);
  const [proxyEndpoint, setProxyEndpoint] = useState(
    primary?.proxyEndpoint || ((import.meta.env.VITE_AI_PROXY_URL as string | undefined) || '')
  );
  const [notes, setNotes] = useState(primary?.notes || '');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!primary) return;
    setProviderName(primary.providerName);
    setModelId(primary.modelId);
    setEnabled(primary.enabled);
    setMonthlyTokenLimit(primary.monthlyTokenLimit);
    setProxyEndpoint(primary.proxyEndpoint || '');
    setNotes(primary.notes || '');
  }, [primary]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const status: AIConfigRecord['status'] = !enabled
        ? 'disabled'
        : proxyEndpoint.trim()
        ? 'configured'
        : 'unconfigured';

      await saveAIConfig(actorId, primary?.id || 'gemini_primary', {
        providerName,
        modelId,
        enabled,
        monthlyTokenLimit,
        tokensUsed: primary?.tokensUsed || 0,
        requestsCount: primary?.requestsCount || 0,
        errorCount: primary?.errorCount || 0,
        status,
        proxyEndpoint: proxyEndpoint.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      await logAuditEvent({
        eventType: 'ai_config_updated',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `ai_configs/${primary?.id || 'gemini_primary'}`,
        summary: `Updated AI config (${modelId}, enabled=${enabled})`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestProxy = async () => {
    if (!canRun || testing) return;
    setTesting(true);
    setTestResult(null);
    const endpoint = proxyEndpoint.trim();

    if (!endpoint) {
      const msg =
        lang === 'ar'
          ? 'لم يتم تعيين رابط الخادم الوسيط (Backend Proxy URL). لا يتم استدعاء مزودي الذكاء الاصطناعي مباشرة من المتصفح لحماية المفاتيح السرية.'
          : 'No Backend Proxy URL is configured. Direct browser API calls with secret keys are blocked by security policy.';
      setTestResult({ ok: false, msg });
      await logAIInvocation(actorId, {
        providerId: primary?.id || 'gemini_primary',
        modelId,
        action: 'proxy_health_check',
        status: 'error',
        errorMessage: 'Backend proxy endpoint not configured',
      });
      setTesting(false);
      return;
    }

    try {
      const res = await fetch(endpoint, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const okMsg = lang === 'ar' ? 'تم التحقق من استجابة الخادم الوسيط بنجاح.' : 'Backend AI proxy responded successfully.';
      setTestResult({ ok: true, msg: okMsg });
      await logAIInvocation(actorId, {
        providerId: primary?.id || 'gemini_primary',
        modelId,
        action: 'proxy_health_check',
        status: 'success',
        tokensUsed: 0,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Connection failed';
      setTestResult({ ok: false, msg: errMsg });
      await logAIInvocation(actorId, {
        providerId: primary?.id || 'gemini_primary',
        modelId,
        action: 'proxy_health_check',
        status: 'error',
        errorMessage: errMsg,
      });
    } finally {
      setTesting(false);
    }
  };

  const computedStatus = !enabled ? 'disabled' : proxyEndpoint.trim() ? 'configured' : 'unconfigured';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.ai.title}</h2>
        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">{t.ai.subtitle}</p>
      </div>

      {/* Security Rule Banner */}
      <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">{t.ai.keyNotice}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Provider Config Form */}
        <AdminCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#00E5FF]" />
              <h3 className="font-display font-bold text-sm sm:text-base">{t.ai.statusLabel}</h3>
            </div>
            <StatusTag
              tone={computedStatus === 'configured' ? 'emerald' : computedStatus === 'disabled' ? 'neutral' : 'amber'}
              label={computedStatus.toUpperCase()}
            />
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className={labelClass}>{t.ai.providerName}</label>
              <input
                required
                disabled={!canManage}
                type="text"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{t.ai.modelId}</label>
                <select
                  disabled={!canManage}
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  className={inputClass}
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t.ai.tokenLimit}</label>
                <input
                  required
                  disabled={!canManage}
                  type="number"
                  min={0}
                  value={monthlyTokenLimit}
                  onChange={(e) => setMonthlyTokenLimit(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>{t.ai.proxyEndpoint}</label>
              <input
                disabled={!canManage}
                type="url"
                value={proxyEndpoint}
                onChange={(e) => setProxyEndpoint(e.target.value)}
                placeholder="https://your-backend-proxy.example.com/api/ai"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t.ai.notes}</label>
              <textarea disabled={!canManage} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                disabled={!canManage}
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="accent-[#00E5FF] w-4 h-4"
              />
              <span>Enable AI Features</span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {canManage && (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? t.loading : t.save}
                </button>
              )}
              {canRun && (
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestProxy}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 hover:border-[#00E5FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-[#00E5FF]" />
                  <span>{testing ? t.loading : t.ai.testProxyBtn}</span>
                </button>
              )}
            </div>

            {testResult && (
              <p
                className={`text-xs font-semibold p-3 rounded-lg border ${
                  testResult.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                }`}
              >
                {testResult.msg}
              </p>
            )}
          </form>
        </AdminCard>

        {/* AI Logs */}
        <AdminCard className="lg:col-span-6 p-6 space-y-4">
          <h3 className="font-display font-bold text-sm sm:text-base">{t.ai.logsTitle}</h3>
          {aiLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500">{t.ai.noLogs}</div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-white/5 max-h-96 overflow-y-auto">
              {aiLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusTag tone={log.status === 'success' ? 'emerald' : 'rose'} label={log.status.toUpperCase()} />
                      <span className="font-mono font-bold">{log.modelId}</span>
                    </div>
                    <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                      {log.action} {log.errorMessage ? `— ${log.errorMessage}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                    {formatTimestamp(log.createdAt, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
