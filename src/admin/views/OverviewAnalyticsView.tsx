import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Download,
  FolderKanban,
  Mail,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  BarChart3,
} from 'lucide-react';
import {
  AdminSection,
  AdminSessionRecord,
  AuditLogRecord,
  ClientRecord,
  MessageRecord,
  OrderRecord,
  PortfolioCMSRecord,
  ProjectRecord,
  ServiceCMSRecord,
  SiteSettingsRecord,
  formatTimestamp,
  toDateMs,
} from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';
import { AdminCard, StatusTag, downloadCsv, downloadJson } from '../components/AdminUI';
import { ConnectionHealth, testConnection } from '../../lib/firebase';
import { Language } from '../../types';

interface OverviewAnalyticsProps {
  mode: 'overview' | 'analytics';
  lang: Language;
  t: AdminTranslations;
  userEmail: string;
  roleLabel: string;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  activeSessionId: string | null;
  clients: ClientRecord[];
  projects: ProjectRecord[];
  orders: OrderRecord[];
  portfolio: PortfolioCMSRecord[];
  services: ServiceCMSRecord[];
  messages: MessageRecord[];
  auditLogs: AuditLogRecord[];
  sessions: AdminSessionRecord[];
  siteSettings: SiteSettingsRecord | null;
  onNavigate: (sec: AdminSection) => void;
  onSeedStudio: () => Promise<void>;
}

type Timeframe = 'daily' | 'weekly' | 'monthly' | 'yearly';

export default function OverviewAnalyticsView({
  mode,
  lang,
  t,
  userEmail,
  roleLabel,
  isSuperAdmin,
  isAdmin,
  activeSessionId,
  clients,
  projects,
  orders,
  portfolio,
  services,
  messages,
  auditLogs,
  sessions,
  siteSettings,
  onNavigate,
  onSeedStudio,
}: OverviewAnalyticsProps) {
  const [health, setHealth] = useState<ConnectionHealth>({
    checkedAt: Date.now(),
    online: true,
    latencyMs: null,
  });
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<Timeframe>('monthly');

  const handleCheckHealth = async () => {
    const res = await testConnection();
    setHealth(res);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await onSeedStudio();
      setSeedMessage(lang === 'ar' ? 'تم فحص ومزامنة الكتالوج بنجاح.' : 'Studio catalog verified & synced.');
    } finally {
      setSeeding(false);
    }
  };

  const activeProjects = projects.filter((p) => !['completed', 'cancelled'].includes(p.status));
  const completedProjects = projects.filter((p) => p.status === 'completed');
  const unreadMessages = messages.filter((m) => m.status === 'unread');
  const activeSessionsCount = sessions.filter((s) => s.status === 'active').length;

  // Timeframe window analytics strictly from real Firestore timestamps
  const analyticsStats = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const windowDays =
      timeframe === 'daily' ? 1 : timeframe === 'weekly' ? 7 : timeframe === 'monthly' ? 30 : 365;
    const currentStart = now - windowDays * dayMs;
    const prevStart = currentStart - windowDays * dayMs;

    const inCurrent = (ts: unknown) => {
      const ms = toDateMs(ts);
      return ms >= currentStart && ms <= now;
    };
    const inPrev = (ts: unknown) => {
      const ms = toDateMs(ts);
      return ms >= prevStart && ms < currentStart;
    };

    const currentProjects = projects.filter((p) => inCurrent(p.createdAt)).length;
    const prevProjects = projects.filter((p) => inPrev(p.createdAt)).length;
    const currentOrders = orders.filter((o) => inCurrent(o.createdAt)).length;
    const prevOrders = orders.filter((o) => inPrev(o.createdAt)).length;
    const currentClients = clients.filter((c) => inCurrent(c.createdAt)).length;
    const prevClients = clients.filter((c) => inPrev(c.createdAt)).length;

    const acceptedRevenue = orders
      .filter((o) => ['accepted', 'converted'].includes(o.status) && typeof o.budget === 'number')
      .reduce((acc, o) => acc + (o.budget || 0), 0);

    const completionRate =
      projects.length > 0 ? Math.round((completedProjects.length / projects.length) * 100) : 0;

    // Build 7 real chronological buckets for SVG trend chart
    const bucketCount = 7;
    const bucketSpan = (windowDays * dayMs) / bucketCount;
    const buckets = Array.from({ length: bucketCount }, (_, i) => {
      const bStart = currentStart + i * bucketSpan;
      const bEnd = bStart + bucketSpan;
      const projCount = projects.filter((p) => {
        const ms = toDateMs(p.createdAt);
        return ms >= bStart && ms <= bEnd;
      }).length;
      const ordCount = orders.filter((o) => {
        const ms = toDateMs(o.createdAt);
        return ms >= bStart && ms <= bEnd;
      }).length;
      const label = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
        month: 'short',
        day: 'numeric',
      }).format(new Date(bEnd));
      return { label, projects: projCount, orders: ordCount, total: projCount + ordCount };
    });

    const projectStatusBreakdown = Object.entries(
      projects.reduce<Record<string, number>>((acc, p) => {
        acc[p.status] = (acc[p.status] || 0) + 1;
        return acc;
      }, {})
    );

    const orderStatusBreakdown = Object.entries(
      orders.reduce<Record<string, number>>((acc, o) => {
        acc[o.status] = (acc[o.status] || 0) + 1;
        return acc;
      }, {})
    );

    return {
      currentProjects,
      prevProjects,
      currentOrders,
      prevOrders,
      currentClients,
      prevClients,
      acceptedRevenue,
      completionRate,
      buckets,
      projectStatusBreakdown,
      orderStatusBreakdown,
    };
  }, [timeframe, projects, orders, clients, completedProjects.length, lang]);

  const maxBucket = Math.max(1, ...analyticsStats.buckets.map((b) => Math.max(b.projects, b.orders)));

  if (mode === 'analytics') {
    const handleExportAnalyticsCsv = () => {
      downloadCsv(
        `fcuts-analytics-${timeframe}.csv`,
        ['Metric', 'Current Period', 'Previous Period'],
        [
          ['Projects Created', analyticsStats.currentProjects, analyticsStats.prevProjects],
          ['Orders Created', analyticsStats.currentOrders, analyticsStats.prevOrders],
          ['Clients Added', analyticsStats.currentClients, analyticsStats.prevClients],
          ['Project Completion Rate (%)', analyticsStats.completionRate, '—'],
          ['Booked Order Value', analyticsStats.acceptedRevenue, '—'],
        ]
      );
    };

    const handleExportAnalyticsJson = () => {
      downloadJson(`fcuts-analytics-${timeframe}.json`, {
        generatedAt: new Date().toISOString(),
        timeframe,
        totals: {
          clients: clients.length,
          projects: projects.length,
          orders: orders.length,
          portfolio: portfolio.length,
          services: services.length,
        },
        periodComparison: {
          currentProjects: analyticsStats.currentProjects,
          prevProjects: analyticsStats.prevProjects,
          currentOrders: analyticsStats.currentOrders,
          prevOrders: analyticsStats.prevOrders,
          currentClients: analyticsStats.currentClients,
          prevClients: analyticsStats.prevClients,
        },
        buckets: analyticsStats.buckets,
      });
    };

    return (
      <div className="space-y-6">
        {/* Header & Timeframe Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.analytics.title}</h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              {t.analytics.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['daily', 'weekly', 'monthly', 'yearly'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-[#00E5FF] text-[#050505] border-[#00E5FF]'
                    : 'border-neutral-200 dark:border-white/15 hover:border-[#00E5FF]'
                }`}
              >
                {t.analytics[tf]}
              </button>
            ))}
            <button
              type="button"
              onClick={handleExportAnalyticsCsv}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.exportCsv}</span>
            </button>
            <button
              type="button"
              onClick={handleExportAnalyticsJson}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.exportJson}</span>
            </button>
          </div>
        </div>

        {/* Comparison KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <AdminCard className="p-5">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">{t.overview.kpiProjects}</p>
            <div className="flex items-baseline justify-between mt-2">
              <span className="font-display font-extrabold text-2xl tabular-nums">{analyticsStats.currentProjects}</span>
              <span className="text-[11px] font-mono text-neutral-500">
                prev: {analyticsStats.prevProjects}
              </span>
            </div>
          </AdminCard>
          <AdminCard className="p-5">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">{t.overview.kpiOrders}</p>
            <div className="flex items-baseline justify-between mt-2">
              <span className="font-display font-extrabold text-2xl tabular-nums">{analyticsStats.currentOrders}</span>
              <span className="text-[11px] font-mono text-neutral-500">
                prev: {analyticsStats.prevOrders}
              </span>
            </div>
          </AdminCard>
          <AdminCard className="p-5">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">{t.analytics.completionRate}</p>
            <div className="flex items-baseline justify-between mt-2">
              <span className="font-display font-extrabold text-2xl text-[#007D91] dark:text-[#00E5FF] tabular-nums">
                {analyticsStats.completionRate}%
              </span>
              <span className="text-[11px] font-mono text-neutral-500">
                {completedProjects.length}/{projects.length}
              </span>
            </div>
          </AdminCard>
          <AdminCard className="p-5">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">{t.analytics.revenueFromOrders}</p>
            <div className="flex items-baseline justify-between mt-2">
              <span className="font-display font-extrabold text-2xl tabular-nums">
                {analyticsStats.acceptedRevenue.toLocaleString()} SAR
              </span>
            </div>
          </AdminCard>
        </div>

        {/* SVG Activity Trend Chart */}
        <AdminCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00E5FF]" />
              <h3 className="font-display font-bold text-sm sm:text-base">{t.analytics.activityTrend}</h3>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#00E5FF]" />
                {t.sections.projects}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" />
                {t.sections.orders}
              </span>
            </div>
          </div>

          <div className="w-full h-56 flex items-end gap-3 pt-4 border-b border-neutral-200 dark:border-white/10 pb-2">
            {analyticsStats.buckets.map((bucket, idx) => {
              const pHeight = Math.round((bucket.projects / maxBucket) * 100);
              const oHeight = Math.round((bucket.orders / maxBucket) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1.5 h-40">
                    <div
                      title={`Projects: ${bucket.projects}`}
                      style={{ height: `${Math.max(4, pHeight)}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-[#00E5FF] transition-all"
                    />
                    <div
                      title={`Orders: ${bucket.orders}`}
                      style={{ height: `${Math.max(4, oHeight)}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-blue-600 transition-all"
                    />
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 truncate max-w-full">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </AdminCard>

        {/* Status Distributions & Honest Visitor Telemetry */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AdminCard className="p-6 space-y-4">
            <h3 className="font-display font-bold text-sm sm:text-base">{t.analytics.projectsByStatus}</h3>
            {analyticsStats.projectStatusBreakdown.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">{t.projects.empty}</p>
            ) : (
              <div className="space-y-3">
                {analyticsStats.projectStatusBreakdown.map(([status, count]) => {
                  const pct = Math.round((count / Math.max(1, projects.length)) * 100);
                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold">
                          {t.projectStatuses[status as keyof typeof t.projectStatuses] || status}
                        </span>
                        <span className="font-mono tabular-nums text-neutral-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-white/5 overflow-hidden">
                        <div className="h-full bg-[#00E5FF]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AdminCard>

          <AdminCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm sm:text-base">{t.analytics.visitorTelemetryTitle}</h3>
              <BarChart3 className="w-4 h-4 text-[#00E5FF]" />
            </div>
            {siteSettings?.analyticsMeasurementId ? (
              <div className="p-4 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/5 text-xs space-y-1.5">
                <p className="font-bold text-[#007D91] dark:text-[#00E5FF]">
                  Measurement ID Configured: {siteSettings.analyticsMeasurementId}
                </p>
                <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {lang === 'ar'
                    ? 'تم حفظ معرف القياس. تعرض هذه البوابة الأرقام التشغيلية من Firestore مباشرة؛ تُعرض إحصائيات الزيارات التفصيلية في وحدة تحكم Google Analytics.'
                    : 'Measurement ID saved. Operational KPIs above are live from Firestore; full session funnels render inside your Google Analytics console.'}
                </p>
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-dashed border-neutral-300 dark:border-white/15 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t.analytics.visitorTelemetryEmpty}
              </div>
            )}

            <div className="pt-2 border-t border-neutral-200 dark:border-white/10">
              <h4 className="font-bold text-xs mb-3">{t.analytics.ordersByStatus}</h4>
              <div className="flex flex-wrap gap-2">
                {analyticsStats.orderStatusBreakdown.map(([status, count]) => (
                  <React.Fragment key={status}>
                    <StatusTag
                      tone="blue"
                      label={`${t.orderStatuses[status as keyof typeof t.orderStatuses] || status}: ${count}`}
                    />
                  </React.Fragment>
                ))}
                {analyticsStats.orderStatusBreakdown.length === 0 && (
                  <span className="text-xs text-neutral-500">{t.orders.empty}</span>
                )}
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    );
  }

  // OVERVIEW / SUPER ADMIN CONTROL CENTER
  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <AdminCard className="p-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && <StatusTag tone="cyan" label={t.overview.superAdminBadge} />}
              <StatusTag tone="blue" label={roleLabel} />
              <StatusTag tone="emerald" label={t.overview.liveSynced} />
            </div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.overview.welcome}</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">{userEmail}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 hover:border-[#00E5FF] text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>{seeding ? t.loading : t.overview.seedBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] hover:bg-[#00c9e0] text-[#050505] text-xs font-extrabold cursor-pointer"
            >
              {t.projects.addProject}
            </button>
          </div>
        </div>
        {seedMessage && (
          <p className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{seedMessage}</span>
          </p>
        )}
      </AdminCard>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <AdminCard className="p-5">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-bold">{t.overview.kpiClients}</span>
            <Users className="w-4 h-4 text-[#00E5FF]" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">{clients.length}</p>
        </AdminCard>
        <AdminCard className="p-5">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-bold">{t.overview.kpiProjects}</span>
            <FolderKanban className="w-4 h-4 text-blue-500" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">{activeProjects.length}</p>
        </AdminCard>
        <AdminCard className="p-5">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-bold">{t.overview.kpiOrders}</span>
            <ShoppingBag className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">{orders.length}</p>
        </AdminCard>
        <AdminCard className="p-5">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-bold">{t.overview.kpiMessages}</span>
            <Mail className="w-4 h-4 text-pink-500" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">{unreadMessages.length}</p>
        </AdminCard>
      </div>

      {/* System Health + Quick Actions + Recent Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AdminCard className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#00E5FF]" />
              <h3 className="font-display font-bold text-sm sm:text-base">{t.overview.healthTitle}</h3>
            </div>
            <button
              type="button"
              onClick={handleCheckHealth}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
              title="Ping Firestore"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-white/5">
              <span className="text-neutral-500 dark:text-neutral-400">{t.overview.firestoreStatus}</span>
              <StatusTag
                tone={health.online ? 'emerald' : 'rose'}
                label={health.online ? t.overview.online : t.overview.offline}
              />
            </div>
            <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-white/5">
              <span className="text-neutral-500 dark:text-neutral-400">{t.overview.latency}</span>
              <span className="font-mono font-bold tabular-nums">
                {health.latencyMs != null ? `${health.latencyMs} ms` : 'Live'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-white/5">
              <span className="text-neutral-500 dark:text-neutral-400">{t.overview.activeSession}</span>
              <span className="font-mono text-[11px] truncate max-w-[160px]">{activeSessionId || '—'}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-neutral-500 dark:text-neutral-400">{t.security.sessionsTitle}</span>
              <span className="font-mono font-bold tabular-nums">{activeSessionsCount}</span>
            </div>
          </div>

          <div className="pt-2">
            <p className="text-xs font-bold mb-2.5">{t.overview.quickActions}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-semibold hover:border-[#00E5FF] text-start cursor-pointer"
              >
                {t.sections.orders}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('portfolio')}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-semibold hover:border-[#00E5FF] text-start cursor-pointer"
              >
                {t.sections.portfolio}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-semibold hover:border-[#00E5FF] text-start cursor-pointer"
              >
                {t.sections.services}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-semibold hover:border-[#00E5FF] text-start cursor-pointer"
              >
                {t.sections.settings}
              </button>
            </div>
          </div>
        </AdminCard>

        <AdminCard className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00E5FF]" />
              <h3 className="font-display font-bold text-sm sm:text-base">{t.overview.recentAudit}</h3>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('security')}
                className="text-xs font-bold text-[#007D91] dark:text-[#00E5FF] hover:underline cursor-pointer"
              >
                {t.sections.security}
              </button>
            )}
          </div>

          {auditLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-neutral-500">
              <Activity className="w-6 h-6 mx-auto mb-2 opacity-40" />
              {t.security.noAudit}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-white/5">
              {auditLogs.slice(0, 7).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusTag
                        tone={log.severity === 'critical' ? 'rose' : log.severity === 'warning' ? 'amber' : 'neutral'}
                        label={log.eventType}
                      />
                      <span className="text-[11px] font-mono text-neutral-500 truncate">{log.actorEmail}</span>
                    </div>
                    <p className="text-xs mt-1 text-neutral-700 dark:text-neutral-300">{log.summary}</p>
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
