import React, { useMemo, useState, useEffect } from 'react';
import { Search, ArrowRight, Users, FolderKanban, ShoppingBag, Film, Sparkles, MessageSquare, Shield } from 'lucide-react';
import { AdminSection, ClientRecord, MessageRecord, OrderRecord, PortfolioCMSRecord, ProjectRecord, ServiceCMSRecord, TeamMemberRecord } from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: AdminSection) => void;
  t: AdminTranslations;
  clients: ClientRecord[];
  projects: ProjectRecord[];
  orders: OrderRecord[];
  portfolio: PortfolioCMSRecord[];
  services: ServiceCMSRecord[];
  messages: MessageRecord[];
  team: TeamMemberRecord[];
}

export default function CommandPalette({
  open,
  onClose,
  onNavigate,
  t,
  clients,
  projects,
  orders,
  portfolio,
  services,
  messages,
  team,
}: CommandPaletteProps) {
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    if (open) setQueryText('');
  }, [open]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list: Array<{ id: string; title: string; subtitle: string; section: AdminSection; kind: string }> = [];

    if (!q) {
      (Object.keys(t.sections) as AdminSection[]).forEach((sec) => {
        list.push({
          id: `nav-${sec}`,
          title: t.sections[sec],
          subtitle: `/${sec}`,
          section: sec,
          kind: 'Navigation',
        });
      });
      return list;
    }

    clients.forEach((c) => {
      if (`${c.fullName} ${c.email} ${c.company || ''}`.toLowerCase().includes(q)) {
        list.push({ id: `c-${c.id}`, title: c.fullName, subtitle: c.email, section: 'crm', kind: 'CRM' });
      }
    });
    projects.forEach((p) => {
      if (`${p.title} ${p.clientName || ''} ${p.status}`.toLowerCase().includes(q)) {
        list.push({ id: `p-${p.id}`, title: p.title, subtitle: p.clientName || p.status, section: 'projects', kind: 'Project' });
      }
    });
    orders.forEach((o) => {
      if (`${o.orderNumber} ${o.clientName} ${o.requestedService}`.toLowerCase().includes(q)) {
        list.push({ id: `o-${o.id}`, title: `${o.orderNumber} — ${o.clientName}`, subtitle: o.requestedService, section: 'orders', kind: 'Order' });
      }
    });
    portfolio.forEach((w) => {
      if (`${w.title} ${w.titleEn} ${w.category}`.toLowerCase().includes(q)) {
        list.push({ id: `pf-${w.id}`, title: w.titleEn || w.title, subtitle: w.category, section: 'portfolio', kind: 'Portfolio' });
      }
    });
    services.forEach((s) => {
      if (`${s.title} ${s.titleEn} ${s.englishTitle}`.toLowerCase().includes(q)) {
        list.push({ id: `s-${s.id}`, title: s.englishTitle, subtitle: s.title, section: 'services', kind: 'Service' });
      }
    });
    messages.forEach((m) => {
      if (`${m.subject} ${m.senderName} ${m.body}`.toLowerCase().includes(q)) {
        list.push({ id: `m-${m.id}`, title: m.subject, subtitle: m.senderName, section: 'comms', kind: 'Message' });
      }
    });
    team.forEach((tm) => {
      if (`${tm.fullName} ${tm.email} ${tm.role}`.toLowerCase().includes(q)) {
        list.push({ id: `t-${tm.id}`, title: tm.fullName, subtitle: `${tm.email} · ${tm.role}`, section: 'team', kind: 'Team' });
      }
    });

    return list.slice(0, 18);
  }, [queryText, clients, projects, orders, portfolio, services, messages, team, t.sections]);

  if (!open) return null;

  const iconForKind = (kind: string) => {
    switch (kind) {
      case 'CRM':
        return <Users className="w-4 h-4 text-[#00E5FF]" />;
      case 'Project':
        return <FolderKanban className="w-4 h-4 text-blue-500" />;
      case 'Order':
        return <ShoppingBag className="w-4 h-4 text-emerald-500" />;
      case 'Portfolio':
        return <Film className="w-4 h-4 text-pink-500" />;
      case 'Service':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'Message':
        return <MessageSquare className="w-4 h-4 text-cyan-500" />;
      case 'Team':
        return <Shield className="w-4 h-4 text-indigo-500" />;
      default:
        return <ArrowRight className="w-4 h-4 text-neutral-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0b0c10] text-neutral-900 dark:text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200 dark:border-white/10">
          <Search className="w-4 h-4 text-[#00E5FF] shrink-0" />
          <input
            autoFocus
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent text-sm focus:outline-none placeholder:text-neutral-400"
          />
          <kbd className="text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-300 dark:border-white/15 text-neutral-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-neutral-100 dark:divide-white/5">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">{t.noResults}</div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.section);
                  onClose();
                }}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                    {iconForKind(item.kind)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold truncate">{item.title}</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-neutral-100 dark:bg-white/5 text-neutral-500 shrink-0">
                  {item.kind}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
