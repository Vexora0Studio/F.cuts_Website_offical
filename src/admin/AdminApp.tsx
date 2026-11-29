import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Command,
  DatabaseBackup,
  ExternalLink,
  Film,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { doc, limit, onSnapshot, orderBy, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db } from '../lib/firebase';
import {
  AdminNotificationRecord,
  AdminSection,
  AdminSessionRecord,
  AIConfigRecord,
  AILogRecord,
  AuditLogRecord,
  BackupRecord,
  ClientRecord,
  MessageRecord,
  OrderRecord,
  PortfolioCMSRecord,
  ProjectRecord,
  ServiceCMSRecord,
  SiteSettingsRecord,
  TeamMemberRecord,
  formatTimestamp,
} from '../types/admin';
import { adminTranslations } from './adminTranslations';
import {
  markNotificationRead,
  seedInitialStudioData,
  subscribeCollection,
} from '../services/firestoreService';
import { contactInfo } from '../data';
import CommandPalette from './components/CommandPalette';
import OverviewAnalyticsView from './views/OverviewAnalyticsView';
import CRMView from './views/CRMView';
import ProjectsView from './views/ProjectsView';
import OrdersView from './views/OrdersView';
import PortfolioServicesView from './views/PortfolioServicesView';
import AICommandView from './views/AICommandView';
import TeamSecurityCommsView from './views/TeamSecurityCommsView';
import BackupsSettingsView from './views/BackupsSettingsView';

const ADMIN_THEME_KEY = 'fcuts_admin_theme';

interface AdminAppProps {
  initialSection: AdminSection;
  onNavigateSection: (section: AdminSection) => void;
  onExitAdmin: () => void;
}

export default function AdminApp({
  initialSection,
  onNavigateSection,
  onExitAdmin,
}: AdminAppProps) {
  const { language, dir, isRTL, toggleLanguage } = useLanguage();
  const t = adminTranslations[language];
  const {
    user,
    authLoading,
    authError,
    role,
    profileName,
    isAuthorized,
    isAdmin,
    isSuperAdmin,
    activeSessionId,
    sessionRevoked,
    externalVerifyUrl,
    externalVerified,
    hasPermission,
    signInWithGoogle,
    logout,
    verifyExternalPasscode,
  } = useAuth();

  const [section, setSection] = useState<AdminSection>(initialSection);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return window.localStorage.getItem(ADMIN_THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // External Passcode State (only rendered when VITE_AUTH_VERIFY_URL is configured)
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [verifyingPasscode, setVerifyingPasscode] = useState(false);

  // Live Firestore Collections
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioCMSRecord[]>([]);
  const [services, setServices] = useState<ServiceCMSRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [aiConfigs, setAiConfigs] = useState<AIConfigRecord[]>([]);
  const [aiLogs, setAiLogs] = useState<AILogRecord[]>([]);
  const [team, setTeam] = useState<TeamMemberRecord[]>([]);
  const [invites, setInvites] = useState<TeamMemberRecord[]>([]);
  const [sessions, setSessions] = useState<AdminSessionRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsRecord | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Subscribe to Firestore collections strictly after RBAC authorization
  useEffect(() => {
    if (!isAuthorized || !user) return;

    const unsubs = [
      subscribeCollection<ClientRecord>('clients', [orderBy('createdAt', 'desc'), limit(200)], setClients),
      subscribeCollection<ProjectRecord>('projects', [orderBy('createdAt', 'desc'), limit(200)], setProjects),
      subscribeCollection<OrderRecord>('orders', [orderBy('createdAt', 'desc'), limit(200)], setOrders),
      subscribeCollection<PortfolioCMSRecord>('portfolio_items', [orderBy('createdAt', 'desc'), limit(100)], setPortfolio),
      subscribeCollection<ServiceCMSRecord>('services', [orderBy('number', 'asc'), limit(50)], setServices),
      subscribeCollection<MessageRecord>('messages', [orderBy('createdAt', 'desc'), limit(100)], setMessages),
      subscribeCollection<AdminNotificationRecord>('notifications', [orderBy('createdAt', 'desc'), limit(50)], setNotifications),
      subscribeCollection<AIConfigRecord>('ai_configs', [limit(20)], setAiConfigs),
      subscribeCollection<AILogRecord>('ai_logs', [orderBy('createdAt', 'desc'), limit(50)], setAiLogs),
      subscribeCollection<TeamMemberRecord>('team_members', [orderBy('createdAt', 'desc'), limit(100)], setTeam),
      subscribeCollection<AdminSessionRecord>(
        'admin_sessions',
        isAdmin
          ? [orderBy('lastSeenAt', 'desc'), limit(60)]
          : [where('uid', '==', user.uid), limit(20)],
        setSessions
      ),
      onSnapshot(doc(db, 'site_settings', 'global'), (snap) => {
        if (snap.exists()) setSiteSettings(snap.data() as SiteSettingsRecord);
      }),
    ];

    if (isAdmin) {
      unsubs.push(
        subscribeCollection<TeamMemberRecord>('team_invites', [orderBy('createdAt', 'desc'), limit(100)], setInvites),
        subscribeCollection<AuditLogRecord>('audit_logs', [orderBy('createdAt', 'desc'), limit(150)], setAuditLogs),
        subscribeCollection<BackupRecord>('backups', [orderBy('createdAt', 'desc'), limit(30)], setBackups)
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAuthorized, user, isAdmin]);

  const navItems = useMemo(() => {
    const all: Array<{
      id: AdminSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      visible: boolean;
      badge?: number;
    }> = [
      { id: 'overview', label: t.sections.overview, icon: LayoutDashboard, visible: true },
      {
        id: 'analytics',
        label: t.sections.analytics,
        icon: BarChart3,
        visible: hasPermission('view_analytics'),
      },
      {
        id: 'crm',
        label: t.sections.crm,
        icon: Users,
        visible: hasPermission('manage_crm') || role === 'viewer',
        badge: clients.length,
      },
      {
        id: 'projects',
        label: t.sections.projects,
        icon: FolderKanban,
        visible: hasPermission('manage_projects') || hasPermission('view_dashboard'),
        badge: projects.filter((p) => !['completed', 'cancelled'].includes(p.status)).length,
      },
      {
        id: 'orders',
        label: t.sections.orders,
        icon: ShoppingBag,
        visible: hasPermission('manage_orders') || role === 'viewer',
        badge: orders.filter((o) => o.status === 'new').length,
      },
      {
        id: 'portfolio',
        label: t.sections.portfolio,
        icon: Film,
        visible: hasPermission('manage_portfolio') || role === 'viewer',
      },
      {
        id: 'services',
        label: t.sections.services,
        icon: Sparkles,
        visible: hasPermission('manage_services') || role === 'viewer',
      },
      {
        id: 'ai',
        label: t.sections.ai,
        icon: Bot,
        visible: hasPermission('manage_ai') || hasPermission('run_ai'),
      },
      {
        id: 'team',
        label: t.sections.team,
        icon: Users,
        visible: isAdmin || role === 'project_manager',
      },
      {
        id: 'comms',
        label: t.sections.comms,
        icon: MessageSquare,
        visible: true,
        badge: messages.filter((m) => m.status === 'unread').length,
      },
      {
        id: 'security',
        label: t.sections.security,
        icon: ShieldCheck,
        visible: isAdmin,
      },
      {
        id: 'backups',
        label: t.sections.backups,
        icon: DatabaseBackup,
        visible: isAdmin,
      },
      {
        id: 'settings',
        label: t.sections.settings,
        icon: Settings,
        visible: isAdmin,
      },
    ];
    return all.filter((i) => i.visible);
  }, [t.sections, hasPermission, role, isAdmin, clients.length, projects, orders, messages]);

  const unreadNotifs = useMemo(() => {
    if (!user) return [];
    return notifications.filter((n) => !(n.readBy || []).includes(user.uid));
  }, [notifications, user]);

  const handleSelectSection = (sec: AdminSection) => {
    setSection(sec);
    onNavigateSection(sec);
    setMobileNavOpen(false);
  };

  // ============================================================
  // AUTH GATE RENDERING
  // ============================================================
  if (authLoading) {
    return (
      <div dir={dir} className={`${theme === 'dark' ? 'dark' : ''} min-h-screen`}>
        <div className="min-h-screen bg-neutral-50 dark:bg-[#050505] text-neutral-900 dark:text-white flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 rounded-full border-2 border-[#00E5FF] border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-mono text-neutral-500">{t.auth.signingIn}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div dir={dir} className={`${theme === 'dark' ? 'dark' : ''} min-h-screen`}>
        <div className="min-h-screen bg-neutral-50 dark:bg-[#050505] text-neutral-900 dark:text-white flex items-center justify-center p-6 relative">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5" dir="ltr">
                <img src={contactInfo.logoPath} alt="f.cuts" className="w-9 h-9 rounded-lg border border-white/15 object-contain bg-[#050505] p-0.5" />
                <div>
                  <span className="font-display font-extrabold text-lg block leading-none">
                    f.<span className="text-[#00E5FF]">cuts</span>
                  </span>
                  <span className="font-mono text-[10px] text-neutral-500">ADMIN V3.0</span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleLanguage}
                className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {language === 'ar' ? 'EN' : 'عربي'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 flex items-center justify-center text-[#007D91] dark:text-[#00E5FF]">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="font-display font-extrabold text-xl">{t.auth.gateTitle}</h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t.auth.gateSubtitle}
              </p>
            </div>

            {sessionRevoked && (
              <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                {t.auth.revokedBanner}
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-mono break-words">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-3 rounded-xl bg-[#00E5FF] hover:bg-[#00c9e0] text-[#050505] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
            >
              {t.auth.signInGoogle}
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2.5 rounded-xl border border-neutral-200 dark:border-white/15 text-xs font-bold text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
            >
              {t.backToPublic}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div dir={dir} className={`${theme === 'dark' ? 'dark' : ''} min-h-screen`}>
        <div className="min-h-screen bg-neutral-50 dark:bg-[#050505] text-neutral-900 dark:text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-white dark:bg-[#0b0c10] p-8 shadow-2xl space-y-5 text-center">
            <ShieldCheck className="w-10 h-10 text-rose-500 mx-auto" />
            <h1 className="font-display font-extrabold text-xl">{t.auth.unauthorizedTitle}</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t.auth.unauthorizedDesc}
            </p>
            <p className="text-xs font-mono bg-neutral-100 dark:bg-white/5 px-3 py-2 rounded-lg">
              {t.auth.signedInAs} {user.email}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={logout}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
              >
                {t.signOut}
              </button>
              <button
                type="button"
                onClick={onExitAdmin}
                className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {t.backToPublic}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (externalVerifyUrl && !externalVerified) {
    return (
      <div dir={dir} className={`${theme === 'dark' ? 'dark' : ''} min-h-screen`}>
        <div className="min-h-screen bg-neutral-50 dark:bg-[#050505] text-neutral-900 dark:text-white flex items-center justify-center p-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setVerifyingPasscode(true);
              setPasscodeError(null);
              const res = await verifyExternalPasscode(passcode);
              if (!res.ok) setPasscodeError(res.message || 'Invalid verification code');
              setVerifyingPasscode(false);
            }}
            className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] p-8 shadow-2xl space-y-5"
          >
            <h1 className="font-display font-extrabold text-xl">{t.auth.passcodeTitle}</h1>
            <p className="text-xs text-neutral-500">{t.auth.passcodeDesc}</p>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={t.auth.passcodeLabel}
              className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-transparent px-4 py-2.5 text-sm"
            />
            {passcodeError && <p className="text-xs text-rose-500">{passcodeError}</p>}
            <button
              type="submit"
              disabled={verifyingPasscode}
              className="w-full py-3 rounded-xl bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
            >
              {verifyingPasscode ? t.loading : t.auth.verifyBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================
  // AUTHENTICATED ADMIN SHELL
  // ============================================================
  const CollapseIcon = isRTL
    ? sidebarCollapsed
      ? ChevronLeft
      : ChevronRight
    : sidebarCollapsed
    ? ChevronRight
    : ChevronLeft;

  return (
    <div dir={dir} className={`${theme === 'dark' ? 'dark' : ''} min-h-screen`}>
      <div className="min-h-screen flex bg-[#f6f7fb] dark:bg-[#050505] text-neutral-900 dark:text-white">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-e border-neutral-200 dark:border-white/10 bg-white dark:bg-[#0b0c10] transition-all duration-200 ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          <div className="h-16 px-4 border-b border-neutral-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden" dir="ltr">
              <img
                src={contactInfo.logoPath}
                alt="f.cuts"
                className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-white/15 object-contain bg-[#050505] p-0.5 shrink-0"
              />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <span className="font-display font-extrabold text-sm block truncate">
                    f.<span className="text-[#00E5FF]">cuts</span>
                  </span>
                  <span className="font-mono text-[10px] text-neutral-500 block">ADMIN V3.0</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="w-7 h-7 rounded-md border border-neutral-200 dark:border-white/15 flex items-center justify-center text-neutral-500 hover:text-[#00E5FF] cursor-pointer shrink-0"
            >
              <CollapseIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#00E5FF]/15 text-[#007D91] dark:text-[#00E5FF] border border-[#00E5FF]/35'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!sidebarCollapsed && item.badge != null && item.badge > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-white/10 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-neutral-200 dark:border-white/10 space-y-1.5">
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-neutral-500 hover:text-[#00E5FF] hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{t.backToPublic}</span>}
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{t.signOut}</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-[80] lg:hidden flex">
            <div className="fixed inset-0 bg-black/70" onClick={() => setMobileNavOpen(false)} />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0b0c10] border-e border-neutral-200 dark:border-white/10 flex flex-col h-full">
              <div className="h-16 px-4 border-b border-neutral-200 dark:border-white/10 flex items-center justify-between">
                <span className="font-display font-extrabold text-sm">
                  f.<span className="text-[#00E5FF]">cuts</span> ADMIN
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 rounded-lg border border-neutral-200 dark:border-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSection(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                        active
                          ? 'bg-[#00E5FF]/15 text-[#007D91] dark:text-[#00E5FF]'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
              <div className="p-3 border-t border-neutral-200 dark:border-white/10 space-y-1.5">
                <button
                  type="button"
                  onClick={onExitAdmin}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-neutral-500 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{t.backToPublic}</span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-40 h-16 px-4 sm:px-6 border-b border-neutral-200 dark:border-white/10 bg-white/90 dark:bg-[#050505]/90 backdrop-blur-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-neutral-200 dark:border-white/15 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-xs font-mono truncate">
                <span className="text-neutral-400 hidden sm:inline">F.CUTS</span>
                <span className="text-neutral-400 hidden sm:inline">/</span>
                <span className="font-bold text-neutral-900 dark:text-white truncate">
                  {t.sections[section]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Command Search Button */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-[#0b0c10] text-xs text-neutral-500 hover:border-[#00E5FF] inline-flex items-center gap-2 cursor-pointer"
              >
                <Command className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span className="hidden md:inline">{t.searchTrigger}</span>
                <kbd className="hidden sm:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-white/10">
                  ⌘K
                </kbd>
              </button>

              {/* Notification Center Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-white/15 flex items-center justify-center relative hover:border-[#00E5FF] cursor-pointer"
                  aria-label={t.notificationsTitle}
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifs.length > 0 && (
                    <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-[#00E5FF] text-[#050505] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadNotifs.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute end-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] shadow-2xl p-4 z-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-xs">{t.notificationsTitle}</span>
                      {unreadNotifs.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await Promise.all(
                              unreadNotifs.map((n) => markNotificationRead(n.id, user.uid, n.readBy || []))
                            );
                          }}
                          className="text-[11px] font-bold text-[#007D91] dark:text-[#00E5FF] cursor-pointer"
                        >
                          {t.markAllRead}
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 dark:divide-white/5">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-neutral-500">{t.noNotifications}</p>
                      ) : (
                        notifications.slice(0, 12).map((n) => {
                          const isUnread = !(n.readBy || []).includes(user.uid);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => markNotificationRead(n.id, user.uid, n.readBy || [])}
                              className={`w-full py-2.5 text-start text-xs space-y-0.5 cursor-pointer ${
                                isUnread ? 'font-semibold' : 'opacity-65'
                              }`}
                            >
                              <p>{language === 'ar' ? n.title : n.titleEn || n.title}</p>
                              {n.body && <p className="text-[11px] text-neutral-500">{n.body}</p>}
                              <p className="text-[10px] font-mono text-neutral-400">
                                {formatTimestamp(n.createdAt, language)}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-white/15 flex items-center justify-center hover:border-[#00E5FF] cursor-pointer"
                title={theme === 'dark' ? t.lightMode : t.darkMode}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Language Switch */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="px-2.5 h-9 rounded-lg border border-neutral-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
              </button>

              {/* User Profile Chip */}
              <div className="hidden xl:flex items-center gap-2 ps-2 border-s border-neutral-200 dark:border-white/10">
                <div className="text-end">
                  <p className="text-xs font-bold leading-tight">{profileName}</p>
                  <p className="text-[10px] font-mono text-[#007D91] dark:text-[#00E5FF] leading-tight">
                    {t.roles[role]}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Active Module Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {(section === 'overview' || section === 'analytics') && (
              <OverviewAnalyticsView
                mode={section}
                lang={language}
                t={t}
                userEmail={user.email || ''}
                roleLabel={t.roles[role]}
                isSuperAdmin={isSuperAdmin}
                isAdmin={isAdmin}
                activeSessionId={activeSessionId}
                clients={clients}
                projects={projects}
                orders={orders}
                portfolio={portfolio}
                services={services}
                messages={messages}
                auditLogs={auditLogs}
                sessions={sessions}
                siteSettings={siteSettings}
                onNavigate={handleSelectSection}
                onSeedStudio={async () => {
                  await seedInitialStudioData(user.uid);
                }}
              />
            )}

            {section === 'crm' && (
              <CRMView
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorName={profileName}
                actorRole={role}
                canManage={hasPermission('manage_crm')}
                canDelete={hasPermission('delete_crm')}
                clients={clients}
                projects={projects}
                orders={orders}
                team={team}
              />
            )}

            {section === 'projects' && (
              <ProjectsView
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorName={profileName}
                actorRole={role}
                canCreate={hasPermission('create_projects')}
                canManage={hasPermission('manage_projects')}
                canDelete={hasPermission('delete_projects')}
                projects={projects}
                clients={clients}
                team={team}
              />
            )}

            {section === 'orders' && (
              <OrdersView
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorRole={role}
                canManage={hasPermission('manage_orders')}
                canConvert={hasPermission('convert_orders')}
                canDelete={isAdmin}
                orders={orders}
                clients={clients}
                team={team}
              />
            )}

            {(section === 'portfolio' || section === 'services') && (
              <PortfolioServicesView
                mode={section}
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorRole={role}
                canManage={
                  section === 'portfolio'
                    ? hasPermission('manage_portfolio')
                    : hasPermission('manage_services')
                }
                canDeleteService={isAdmin}
                portfolio={portfolio}
                services={services}
              />
            )}

            {section === 'ai' && (
              <AICommandView
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorRole={role}
                canManage={hasPermission('manage_ai')}
                canRun={hasPermission('run_ai')}
                aiConfigs={aiConfigs}
                aiLogs={aiLogs}
              />
            )}

            {(section === 'team' || section === 'comms' || section === 'security') && (
              <TeamSecurityCommsView
                mode={section}
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorName={profileName}
                actorRole={role}
                isAdmin={isAdmin}
                isSuperAdmin={isSuperAdmin}
                activeSessionId={activeSessionId}
                team={team}
                invites={invites}
                projects={projects}
                messages={messages}
                sessions={sessions}
                auditLogs={auditLogs}
              />
            )}

            {(section === 'backups' || section === 'settings') && (
              <BackupsSettingsView
                mode={section}
                lang={language}
                t={t}
                actorId={user.uid}
                actorEmail={user.email || ''}
                actorRole={role}
                isAdmin={isAdmin}
                isSuperAdmin={isSuperAdmin}
                backups={backups}
                siteSettings={siteSettings}
              />
            )}
          </main>
        </div>

        {/* Cmd/Ctrl+K Command Palette */}
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onNavigate={handleSelectSection}
          t={t}
          clients={clients}
          projects={projects}
          orders={orders}
          portfolio={portfolio}
          services={services}
          messages={messages}
          team={team}
        />
      </div>
    </div>
  );
}
