import React, { useMemo, useState } from 'react';
import { ArrowRightCircle, Check, Edit3, HelpCircle, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ALL_ORDER_STATUSES,
  ALL_PROJECT_TYPES,
  ClientRecord,
  OrderRecord,
  OrderStatus,
  ProjectType,
  TeamMemberRecord,
} from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';
import {
  AdminCard,
  ConfirmDialog,
  ModalShell,
  StatusTag,
  inputClass,
  labelClass,
} from '../components/AdminUI';
import {
  convertOrderToProject,
  deleteOrderRecord,
  logAuditEvent,
  saveOrder,
} from '../../services/firestoreService';

interface OrdersViewProps {
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  canManage: boolean;
  canConvert: boolean;
  canDelete: boolean;
  orders: OrderRecord[];
  clients: ClientRecord[];
  team: TeamMemberRecord[];
}

export default function OrdersView({
  t,
  actorId,
  actorEmail,
  actorRole,
  canManage,
  canConvert,
  canDelete,
  orders,
  clients,
  team,
}: OrdersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OrderRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [convertTarget, setConvertTarget] = useState<OrderRecord | null>(null);
  const [convertType, setConvertType] = useState<ProjectType>('video_editing');
  const [deleteTarget, setDeleteTarget] = useState<OrderRecord | null>(null);

  const [orderNumber, setOrderNumber] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [requestedService, setRequestedService] = useState('');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState('SAR');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<OrderStatus>('new');
  const [assignedToId, setAssignedToId] = useState('');
  const [description, setDescription] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return `${o.orderNumber} ${o.clientName} ${o.requestedService}`.toLowerCase().includes(q);
    });
  }, [orders, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setOrderNumber(`ORD-${Date.now().toString().slice(-6)}`);
    setClientId('');
    setClientName('');
    setClientEmail('');
    setRequestedService('Long Form Video Editing');
    setBudget('');
    setCurrency('SAR');
    setDeadline('');
    setStatus('new');
    setAssignedToId('');
    setDescription('');
    setInternalNotes('');
    setModalOpen(true);
  };

  const openEdit = (o: OrderRecord) => {
    setEditing(o);
    setOrderNumber(o.orderNumber);
    setClientId(o.clientId || '');
    setClientName(o.clientName);
    setClientEmail(o.clientEmail || '');
    setRequestedService(o.requestedService);
    setBudget(o.budget != null ? String(o.budget) : '');
    setCurrency(o.currency || 'SAR');
    setDeadline(o.deadline || '');
    setStatus(o.status);
    setAssignedToId(o.assignedToId || '');
    setDescription(o.description || '');
    setInternalNotes(o.internalNotes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const staff = team.find((m) => (m.uid || m.id) === assignedToId);
      const id = await saveOrder(
        actorId,
        {
          orderNumber,
          clientId: clientId || undefined,
          clientName,
          clientEmail: clientEmail || undefined,
          requestedService,
          description: description || undefined,
          budget: budget ? Number(budget) : undefined,
          currency,
          deadline: deadline || undefined,
          status,
          assignedToId: assignedToId || undefined,
          assignedToName: staff?.fullName,
          internalNotes: internalNotes || undefined,
          linkedProjectId: editing?.linkedProjectId,
        },
        editing?.id
      );

      await logAuditEvent({
        eventType: editing ? 'order_updated' : 'order_created',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `orders/${id}`,
        summary: `${editing ? 'Updated' : 'Created'} order ${orderNumber} (${status})`,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const quickStatus = async (o: OrderRecord, nextStatus: OrderStatus) => {
    if (!canManage) return;
    await saveOrder(actorId, { ...o, status: nextStatus }, o.id);
    await logAuditEvent({
      eventType: 'order_status_changed',
      severity: 'info',
      actorId,
      actorEmail,
      actorRole,
      targetResource: `orders/${o.id}`,
      summary: `Order ${o.orderNumber} status -> ${nextStatus}`,
    });
  };

  const handleConvert = async () => {
    if (!convertTarget || !canConvert) return;
    await convertOrderToProject(convertTarget, actorId, actorEmail, actorRole, convertType);
    setConvertTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    await deleteOrderRecord(deleteTarget.id);
    await logAuditEvent({
      eventType: 'order_deleted',
      severity: 'warning',
      actorId,
      actorEmail,
      actorRole,
      targetResource: `orders/${deleteTarget.id}`,
      summary: `Deleted order ${deleteTarget.orderNumber}`,
    });
    setDeleteTarget(null);
  };

  const toneForStatus = (s: OrderStatus) => {
    if (s === 'converted' || s === 'accepted') return 'emerald';
    if (s === 'info_requested') return 'amber';
    if (s === 'rejected' || s === 'cancelled') return 'rose';
    return 'cyan';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.orders.title}</h2>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t.orders.addOrder}</span>
          </button>
        )}
      </div>

      <AdminCard className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTrigger}
            className={`${inputClass} ps-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className={`${inputClass} sm:w-52`}
        >
          <option value="all">{t.orders.status}: All</option>
          {ALL_ORDER_STATUSES.map((os) => (
            <option key={os} value={os}>
              {t.orderStatuses[os]}
            </option>
          ))}
        </select>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">{t.orders.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-start">
              <thead className="bg-neutral-50 dark:bg-white/5 border-b border-neutral-200 dark:border-white/10 text-[11px] uppercase text-neutral-500 font-mono">
                <tr>
                  <th className="px-4 py-3 text-start">{t.orders.orderNumber}</th>
                  <th className="px-4 py-3 text-start">{t.orders.clientName}</th>
                  <th className="px-4 py-3 text-start">{t.orders.requestedService}</th>
                  <th className="px-4 py-3 text-start">{t.orders.budget}</th>
                  <th className="px-4 py-3 text-start">{t.orders.status}</th>
                  <th className="px-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                {filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-neutral-50 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5 font-mono font-bold text-[#007D91] dark:text-[#00E5FF]">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold">{ord.clientName}</p>
                      <p className="text-[11px] text-neutral-500">{ord.clientEmail || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">{ord.requestedService}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">
                      {ord.budget != null ? `${ord.budget.toLocaleString()} ${ord.currency || 'SAR'}` : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusTag tone={toneForStatus(ord.status)} label={t.orderStatuses[ord.status]} />
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {canManage && ord.status !== 'converted' && (
                          <>
                            <button
                              type="button"
                              onClick={() => quickStatus(ord, 'accepted')}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-emerald-500 text-emerald-500 cursor-pointer"
                              title={t.orders.accept}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => quickStatus(ord, 'info_requested')}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-amber-500 text-amber-500 cursor-pointer"
                              title={t.orders.requestInfo}
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => quickStatus(ord, 'rejected')}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                              title={t.orders.reject}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {canConvert && ord.status !== 'converted' && ord.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => setConvertTarget(ord)}
                            className="px-2.5 py-1 rounded-lg bg-[#00E5FF] text-[#050505] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            <span>{t.orders.convertToProject}</span>
                          </button>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => openEdit(ord)}
                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ord)}
                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Convert Order -> Project Modal */}
      <ModalShell
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title={t.orders.convertToProject}
        subtitle={convertTarget ? `${convertTarget.orderNumber} · ${convertTarget.clientName}` : ''}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className={labelClass}>{t.projects.type}</label>
            <select
              value={convertType}
              onChange={(e) => setConvertType(e.target.value as ProjectType)}
              className={inputClass}
            >
              {ALL_PROJECT_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {t.projectTypes[pt]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConvertTarget(null)}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleConvert}
              className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
            >
              {t.orders.convertToProject}
            </button>
          </div>
        </div>
      </ModalShell>

      {/* Create / Edit Order Modal */}
      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `${t.edit}: ${editing.orderNumber}` : t.orders.addOrder}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{t.orders.orderNumber}</label>
              <input required type="text" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.projects.client}</label>
              <select
                value={clientId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setClientId(cid);
                  const found = clients.find((c) => c.id === cid);
                  if (found) {
                    setClientName(found.fullName);
                    setClientEmail(found.email);
                  }
                }}
                className={inputClass}
              >
                <option value="">Custom / Manual</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.orders.clientName}</label>
              <input required type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.crm.email}</label>
              <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>{t.orders.requestedService}</label>
              <input required type="text" value={requestedService} onChange={(e) => setRequestedService(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.orders.budget}</label>
              <input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.services.currency}</label>
              <input type="text" value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.orders.status}</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className={inputClass}>
                {ALL_ORDER_STATUSES.map((os) => (
                  <option key={os} value={os}>
                    {t.orderStatuses[os]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.orders.assignedTo}</label>
              <select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)} className={inputClass}>
                <option value="">—</option>
                {team.map((m) => (
                  <option key={m.id} value={m.uid || m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.projects.deadline}</label>
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>{t.comms.body}</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>{t.orders.internalNotes}</label>
            <textarea rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} className={inputClass} />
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
        message={t.orders.deleteConfirm}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
