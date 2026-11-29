import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2, UserCheck, MessageSquarePlus } from 'lucide-react';
import {
  ClientActivityRecord,
  ClientRecord,
  ClientStatus,
  OrderRecord,
  ProjectRecord,
  TeamMemberRecord,
  formatTimestamp,
} from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';
import { Language } from '../../types';
import {
  AdminCard,
  ConfirmDialog,
  ModalShell,
  StatusTag,
  downloadCsv,
  inputClass,
  labelClass,
} from '../components/AdminUI';
import {
  addClientActivity,
  deleteClientRecord,
  fetchClientActivities,
  logAuditEvent,
  saveClient,
} from '../../services/firestoreService';

interface CRMViewProps {
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  canManage: boolean;
  canDelete: boolean;
  clients: ClientRecord[];
  projects: ProjectRecord[];
  orders: OrderRecord[];
  team: TeamMemberRecord[];
}

export default function CRMView({
  lang,
  t,
  actorId,
  actorEmail,
  actorName,
  actorRole,
  canManage,
  canDelete,
  clients,
  projects,
  orders,
  team,
}: CRMViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [selectedClient, setSelectedClient] = useState<ClientRecord | null>(null);
  const [activities, setActivities] = useState<ClientActivityRecord[]>([]);
  const [activityNote, setActivityNote] = useState('');
  const [activityType, setActivityType] = useState<ClientActivityRecord['type']>('note');

  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState<ClientStatus>('lead');
  const [accountManagerId, setAccountManagerId] = useState('');
  const [notes, setNotes] = useState('');
  const [attachmentsText, setAttachmentsText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (!q) return true;
        return `${c.fullName} ${c.email} ${c.company || ''} ${c.phone || ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (sortBy === 'name' ? a.fullName.localeCompare(b.fullName) : 0));
  }, [clients, search, statusFilter, sortBy]);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setStatus('lead');
    setAccountManagerId('');
    setNotes('');
    setAttachmentsText('');
    setModalOpen(true);
  };

  const openEdit = (c: ClientRecord) => {
    setEditing(c);
    setFullName(c.fullName);
    setEmail(c.email);
    setPhone(c.phone || '');
    setCompany(c.company || '');
    setStatus(c.status);
    setAccountManagerId(c.accountManagerId || '');
    setNotes(c.notes || '');
    setAttachmentsText((c.attachments || []).join('\n'));
    setModalOpen(true);
  };

  const openProfile = async (c: ClientRecord) => {
    setSelectedClient(c);
    setActivities([]);
    try {
      const list = await fetchClientActivities(c.id);
      setActivities(list);
    } catch {
      setActivities([]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const manager = team.find((m) => (m.uid || m.id) === accountManagerId);
      const clientProjectsCount = editing
        ? projects.filter((p) => p.clientId === editing.id).length
        : 0;
      const savedId = await saveClient(
        actorId,
        {
          fullName,
          email,
          phone,
          company,
          status,
          accountManagerId: accountManagerId || undefined,
          accountManagerName: manager?.fullName,
          totalProjects: clientProjectsCount,
          notes,
          attachments: attachmentsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        editing?.id
      );

      await logAuditEvent({
        eventType: editing ? 'client_updated' : 'client_created',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `clients/${savedId}`,
        summary: `${editing ? 'Updated' : 'Created'} CRM client "${fullName}"`,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    await deleteClientRecord(deleteTarget.id);
    await logAuditEvent({
      eventType: 'client_deleted',
      severity: 'warning',
      actorId,
      actorEmail,
      actorRole,
      targetResource: `clients/${deleteTarget.id}`,
      summary: `Deleted CRM client "${deleteTarget.fullName}"`,
    });
    if (selectedClient?.id === deleteTarget.id) setSelectedClient(null);
    setDeleteTarget(null);
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !activityNote.trim() || !canManage) return;
    await addClientActivity(selectedClient.id, actorId, actorName, activityType, activityNote);
    setActivityNote('');
    const refreshed = await fetchClientActivities(selectedClient.id);
    setActivities(refreshed);
  };

  const handleExport = () => {
    downloadCsv(
      'fcuts-clients.csv',
      ['ID', 'Full Name', 'Email', 'Phone', 'Company', 'Status', 'Account Manager', 'Projects'],
      filtered.map((c) => [
        c.id,
        c.fullName,
        c.email,
        c.phone || '',
        c.company || '',
        c.status,
        c.accountManagerName || '',
        projects.filter((p) => p.clientId === c.id).length,
      ])
    );
  };

  const toneForStatus = (s: ClientStatus) => {
    if (s === 'vip') return 'cyan';
    if (s === 'active') return 'emerald';
    if (s === 'lead') return 'blue';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.crm.title}</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportCsv}</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] hover:bg-[#00c8df] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.crm.addClient}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <AdminCard className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.crm.searchPlaceholder}
            className={`${inputClass} ps-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ClientStatus)}
          className={`${inputClass} sm:w-44`}
        >
          <option value="all">{t.crm.allStatuses}</option>
          <option value="lead">Lead</option>
          <option value="active">Active</option>
          <option value="vip">VIP</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'name')}
          className={`${inputClass} sm:w-40`}
        >
          <option value="newest">Newest</option>
          <option value="name">A → Z</option>
        </select>
      </AdminCard>

      {/* CRM Table */}
      <AdminCard className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">{t.crm.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-start">
              <thead className="bg-neutral-50 dark:bg-white/5 border-b border-neutral-200 dark:border-white/10 text-[11px] uppercase text-neutral-500 font-mono">
                <tr>
                  <th className="px-4 py-3 text-start">{t.crm.fullName}</th>
                  <th className="px-4 py-3 text-start">{t.crm.company}</th>
                  <th className="px-4 py-3 text-start">{t.crm.status}</th>
                  <th className="px-4 py-3 text-start">{t.crm.manager}</th>
                  <th className="px-4 py-3 text-start">{t.sections.projects}</th>
                  <th className="px-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                {filtered.map((client) => {
                  const linkedProjects = projects.filter((p) => p.clientId === client.id).length;
                  return (
                    <tr
                      key={client.id}
                      onClick={() => openProfile(client)}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold">{client.fullName}</p>
                        <p className="text-[11px] font-mono text-neutral-500">{client.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-neutral-600 dark:text-neutral-300">
                        {client.company || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusTag tone={toneForStatus(client.status)} label={client.status.toUpperCase()} />
                      </td>
                      <td className="px-4 py-3.5 text-neutral-600 dark:text-neutral-300">
                        {client.accountManagerName || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold tabular-nums">{linkedProjects}</td>
                      <td className="px-4 py-3.5 text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => openEdit(client)}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                              title={t.edit}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(client)}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                              title={t.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Client Profile & Activity Drawer */}
      <ModalShell
        open={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={selectedClient?.fullName || ''}
        subtitle={selectedClient ? `${selectedClient.email} · ${selectedClient.company || 'Individual'}` : ''}
        maxWidth="max-w-3xl"
      >
        {selectedClient && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                <p className="text-neutral-500">{t.crm.status}</p>
                <p className="font-bold uppercase mt-1">{selectedClient.status}</p>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                <p className="text-neutral-500">{t.crm.phone}</p>
                <p className="font-mono font-bold mt-1">{selectedClient.phone || '—'}</p>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                <p className="text-neutral-500">{t.sections.projects}</p>
                <p className="font-mono font-bold mt-1 tabular-nums">
                  {projects.filter((p) => p.clientId === selectedClient.id).length}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                <p className="text-neutral-500">{t.sections.orders}</p>
                <p className="font-mono font-bold mt-1 tabular-nums">
                  {orders.filter((o) => o.clientId === selectedClient.id).length}
                </p>
              </div>
            </div>

            {selectedClient.notes && (
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-xs">
                <p className="font-bold mb-1">{t.crm.notes}</p>
                <p className="text-neutral-600 dark:text-neutral-300 whitespace-pre-line">{selectedClient.notes}</p>
              </div>
            )}

            {selectedClient.attachments && selectedClient.attachments.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <p className="font-bold">{t.crm.attachments}</p>
                <div className="flex flex-wrap gap-2">
                  {selectedClient.attachments.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/15 text-[#007D91] dark:text-[#00E5FF] font-mono text-[11px] hover:underline"
                    >
                      Attachment #{idx + 1}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-neutral-200 dark:border-white/10 pt-5 space-y-4">
              <h4 className="font-display font-bold text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#00E5FF]" />
                <span>{t.crm.timeline}</span>
              </h4>

              {canManage && (
                <form onSubmit={handleAddActivity} className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ClientActivityRecord['type'])}
                    className={`${inputClass} sm:w-36`}
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="project">Project</option>
                    <option value="order">Order</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={activityNote}
                    onChange={(e) => setActivityNote(e.target.value)}
                    placeholder={t.crm.addActivity}
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>{t.crm.addActivity}</span>
                  </button>
                </form>
              )}

              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {activities.length === 0 ? (
                  <p className="text-xs text-neutral-500">—</p>
                ) : (
                  activities.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-xs flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono text-[10px] uppercase text-[#007D91] dark:text-[#00E5FF] font-bold">
                          {act.type} · {act.authorName}
                        </span>
                        <p className="mt-0.5 text-neutral-700 dark:text-neutral-200">{act.summary}</p>
                      </div>
                      <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                        {formatTimestamp(act.createdAt, lang)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Create / Edit Modal */}
      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `${t.edit}: ${editing.fullName}` : t.crm.addClient}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{t.crm.fullName}</label>
              <input required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.crm.email}</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.crm.phone}</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.crm.company}</label>
              <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.crm.status}</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ClientStatus)} className={inputClass}>
                <option value="lead">Lead</option>
                <option value="active">Active</option>
                <option value="vip">VIP</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.crm.manager}</label>
              <select value={accountManagerId} onChange={(e) => setAccountManagerId(e.target.value)} className={inputClass}>
                <option value="">—</option>
                {team.map((m) => (
                  <option key={m.id} value={m.uid || m.id}>
                    {m.fullName} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>{t.crm.notes}</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>{t.crm.attachments}</label>
            <textarea rows={2} value={attachmentsText} onChange={(e) => setAttachmentsText(e.target.value)} className={inputClass} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {saving ? t.loading : t.save}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.delete}
        message={t.crm.deleteConfirm}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
