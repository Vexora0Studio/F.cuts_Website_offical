import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  ExternalLink,
  Kanban,
  MessageSquare,
  Plus,
  Search,
  Square,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import {
  ALL_PROJECT_STATUSES,
  ALL_PROJECT_TYPES,
  ClientRecord,
  ProjectCommentRecord,
  ProjectMilestone,
  ProjectPriority,
  ProjectRecord,
  ProjectStatus,
  ProjectType,
  StaffRole,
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
  inputClass,
  labelClass,
} from '../components/AdminUI';
import {
  addProjectComment,
  deleteProjectRecord,
  fetchProjectComments,
  logAuditEvent,
  saveProject,
} from '../../services/firestoreService';

interface ProjectsViewProps {
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorName: string;
  actorRole: StaffRole;
  canCreate: boolean;
  canManage: boolean;
  canDelete: boolean;
  projects: ProjectRecord[];
  clients: ClientRecord[];
  team: TeamMemberRecord[];
}

export default function ProjectsView({
  lang,
  t,
  actorId,
  actorEmail,
  actorName,
  actorRole,
  canCreate,
  canManage,
  canDelete,
  projects,
  clients,
  team,
}: ProjectsViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('kanban');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ProjectType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [detailProject, setDetailProject] = useState<ProjectRecord | null>(null);
  const [comments, setComments] = useState<ProjectCommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [isRevisionReq, setIsRevisionReq] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('video_editing');
  const [status, setStatus] = useState<ProjectStatus>('new');
  const [priority, setPriority] = useState<ProjectPriority>('medium');
  const [assignedEditorId, setAssignedEditorId] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [progress, setProgress] = useState(0);
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [referencesText, setReferencesText] = useState('');
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');

  const isEditorOnly = actorRole === 'video_editor' || actorRole === 'motion_designer';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (typeFilter !== 'all' && p.projectType !== typeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.clientName || ''} ${p.assignedEditorName || ''}`.toLowerCase().includes(q);
    });
  }, [projects, search, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setClientId('');
    setProjectType('video_editing');
    setStatus('new');
    setPriority('medium');
    setAssignedEditorId('');
    setDeadline('');
    setDescription('');
    setProgress(0);
    setDeliverableUrl('');
    setReferencesText('');
    setMilestones([
      { id: 'm1', title: 'Raw Footage Intake', completed: false },
      { id: 'm2', title: 'Rough Cut', completed: false },
      { id: 'm3', title: 'Final 4K Export', completed: false },
    ]);
    setModalOpen(true);
  };

  const openEdit = (p: ProjectRecord) => {
    setEditing(p);
    setTitle(p.title);
    setClientId(p.clientId || '');
    setProjectType(p.projectType);
    setStatus(p.status);
    setPriority(p.priority);
    setAssignedEditorId(p.assignedEditorId || '');
    setDeadline(p.deadline || '');
    setDescription(p.description || '');
    setProgress(p.progress || 0);
    setDeliverableUrl(p.deliverableUrl || '');
    setReferencesText((p.references || []).join('\n'));
    setMilestones(p.milestones || []);
    setModalOpen(true);
  };

  const openDetail = async (p: ProjectRecord) => {
    setDetailProject(p);
    setComments([]);
    try {
      const list = await fetchProjectComments(p.id);
      setComments(list);
    } catch {
      setComments([]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const client = clients.find((c) => c.id === clientId);
      const editor = team.find((m) => (m.uid || m.id) === assignedEditorId);
      const id = await saveProject(
        actorId,
        {
          title,
          clientId: clientId || undefined,
          clientName: client?.fullName,
          projectType,
          status,
          priority,
          assignedEditorId: assignedEditorId || undefined,
          assignedEditorName: editor?.fullName,
          deadline: deadline || undefined,
          description: description || undefined,
          progress,
          deliverableUrl: deliverableUrl || undefined,
          references: referencesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          milestones,
          revisionCount: editing?.revisionCount || 0,
        },
        editing?.id,
        Boolean(editing && isEditorOnly)
      );

      await logAuditEvent({
        eventType: editing ? 'project_updated' : 'project_created',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `projects/${id}`,
        summary: `${editing ? 'Updated' : 'Created'} project "${title}" (${status})`,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailProject || !commentText.trim() || actorRole === 'viewer') return;
    await addProjectComment(
      detailProject.id,
      actorId,
      actorName,
      commentText,
      isRevisionReq,
      detailProject.revisionCount || 0
    );
    setCommentText('');
    setIsRevisionReq(false);
    const refreshed = await fetchProjectComments(detailProject.id);
    setComments(refreshed);
  };

  const handleDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    await deleteProjectRecord(deleteTarget.id);
    await logAuditEvent({
      eventType: 'project_deleted',
      severity: 'warning',
      actorId,
      actorEmail,
      actorRole,
      targetResource: `projects/${deleteTarget.id}`,
      summary: `Deleted project "${deleteTarget.title}"`,
    });
    if (detailProject?.id === deleteTarget.id) setDetailProject(null);
    setDeleteTarget(null);
  };

  const toneForStatus = (s: ProjectStatus) => {
    if (s === 'completed' || s === 'approved') return 'emerald';
    if (s === 'in_progress' || s === 'editing') return 'cyan';
    if (s === 'revision_requested') return 'amber';
    if (s === 'cancelled') return 'rose';
    return 'blue';
  };

  const kanbanColumns: ProjectStatus[] = [
    'new',
    'in_progress',
    'editing',
    'under_review',
    'revision_requested',
    'completed',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.projects.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-neutral-200 dark:border-white/15 p-0.5 bg-white dark:bg-[#0b0c10]">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#00E5FF] text-[#050505]'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>{t.projects.kanbanView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#00E5FF] text-[#050505]'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>{t.projects.tableView}</span>
            </button>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.projects.addProject}</span>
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
            placeholder={t.searchTrigger}
            className={`${inputClass} ps-9`}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | ProjectType)}
          className={`${inputClass} sm:w-48`}
        >
          <option value="all">{t.projects.type}: All</option>
          {ALL_PROJECT_TYPES.map((pt) => (
            <option key={pt} value={pt}>
              {t.projectTypes[pt]}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
          className={`${inputClass} sm:w-48`}
        >
          <option value="all">{t.projects.status}: All</option>
          {ALL_PROJECT_STATUSES.map((ps) => (
            <option key={ps} value={ps}>
              {t.projectStatuses[ps]}
            </option>
          ))}
        </select>
      </AdminCard>

      {/* Kanban or Table */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {kanbanColumns.map((colStatus) => {
            const colItems = filtered.filter((p) =>
              colStatus === 'new' ? p.status === 'new' || p.status === 'pending' : p.status === colStatus
            );
            return (
              <React.Fragment key={colStatus}>
                <AdminCard className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-white/10">
                    <StatusTag tone={toneForStatus(colStatus)} label={t.projectStatuses[colStatus]} />
                    <span className="font-mono text-xs font-bold text-neutral-500 tabular-nums">{colItems.length}</span>
                  </div>
                  <div className="space-y-3">
                    {colItems.length === 0 ? (
                      <p className="text-[11px] text-neutral-400 text-center py-6">—</p>
                    ) : (
                      colItems.map((proj) => (
                        <div
                          key={proj.id}
                          onClick={() => openDetail(proj)}
                          className="p-3.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#050505] hover:border-[#00E5FF] transition-colors cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-xs sm:text-sm line-clamp-1">{proj.title}</h4>
                            <span className="text-[10px] font-mono uppercase text-neutral-500 shrink-0">
                              {t.priorities[proj.priority]}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {t.projectTypes[proj.projectType]} · {proj.clientName || 'Studio'}
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
                            <div className="h-full bg-[#00E5FF]" style={{ width: `${proj.progress || 0}%` }} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500">
                            <span>{proj.assignedEditorName || 'Unassigned'}</span>
                            <span>{proj.progress || 0}%</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </AdminCard>
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <AdminCard className="overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500">{t.projects.empty}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-neutral-50 dark:bg-white/5 border-b border-neutral-200 dark:border-white/10 text-[11px] uppercase text-neutral-500 font-mono">
                  <tr>
                    <th className="px-4 py-3 text-start">{t.projects.projectTitle}</th>
                    <th className="px-4 py-3 text-start">{t.projects.type}</th>
                    <th className="px-4 py-3 text-start">{t.projects.status}</th>
                    <th className="px-4 py-3 text-start">{t.projects.editor}</th>
                    <th className="px-4 py-3 text-start">{t.projects.progress}</th>
                    <th className="px-4 py-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                  {filtered.map((proj) => (
                    <tr
                      key={proj.id}
                      onClick={() => openDetail(proj)}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold">{proj.title}</p>
                        <p className="text-[11px] text-neutral-500">{proj.clientName || '—'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">{t.projectTypes[proj.projectType]}</td>
                      <td className="px-4 py-3.5">
                        <StatusTag tone={toneForStatus(proj.status)} label={t.projectStatuses[proj.status]} />
                      </td>
                      <td className="px-4 py-3.5 text-xs">{proj.assignedEditorName || '—'}</td>
                      <td className="px-4 py-3.5 font-mono tabular-nums">{proj.progress}%</td>
                      <td className="px-4 py-3.5 text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => openEdit(proj)}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(proj)}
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
      )}

      {/* Project Detail & Comments Drawer */}
      <ModalShell
        open={Boolean(detailProject)}
        onClose={() => setDetailProject(null)}
        title={detailProject?.title || ''}
        subtitle={
          detailProject
            ? `${t.projectTypes[detailProject.projectType]} · ${t.projectStatuses[detailProject.status]}`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {detailProject && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <StatusTag tone={toneForStatus(detailProject.status)} label={t.projectStatuses[detailProject.status]} />
                <StatusTag tone="neutral" label={`${t.projects.progress}: ${detailProject.progress}%`} />
                <StatusTag tone="amber" label={`Revisions: ${detailProject.revisionCount || 0}`} />
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    const p = detailProject;
                    setDetailProject(null);
                    openEdit(p);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold hover:border-[#00E5FF] cursor-pointer"
                >
                  {t.edit}
                </button>
              )}
            </div>

            {detailProject.description && (
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed bg-neutral-50 dark:bg-white/5 p-4 rounded-xl border border-neutral-200 dark:border-white/10">
                {detailProject.description}
              </p>
            )}

            {detailProject.deliverableUrl && (
              <a
                href={detailProject.deliverableUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#007D91] dark:text-[#00E5FF] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.projects.deliverableUrl}</span>
              </a>
            )}

            {detailProject.milestones && detailProject.milestones.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold">{t.projects.milestones}</p>
                <div className="space-y-1.5">
                  {detailProject.milestones.map((m) => (
                    <div key={m.id} className="flex items-center gap-2 text-xs">
                      {m.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Square className="w-4 h-4 text-neutral-400" />
                      )}
                      <span className={m.completed ? 'line-through text-neutral-400' : ''}>{m.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments & Revision Thread */}
            <div className="border-t border-neutral-200 dark:border-white/10 pt-5 space-y-4">
              <h4 className="font-display font-bold text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#00E5FF]" />
                <span>{t.projects.comments}</span>
              </h4>

              {actorRole !== 'viewer' && (
                <form onSubmit={handlePostComment} className="space-y-2.5">
                  <textarea
                    rows={2}
                    required
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={t.projects.addComment}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRevisionReq}
                        onChange={(e) => setIsRevisionReq(e.target.checked)}
                        className="accent-amber-500 w-4 h-4"
                      />
                      <span>{t.projects.requestRevision}</span>
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
                    >
                      {t.projects.addComment}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5 max-h-56 overflow-y-auto">
                {comments.length === 0 ? (
                  <p className="text-xs text-neutral-500">—</p>
                ) : (
                  comments.map((cm) => (
                    <div
                      key={cm.id}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold">
                          {cm.authorName}{' '}
                          {cm.isRevisionRequest && <StatusTag tone="amber" label="REVISION" />}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-500">
                          {formatTimestamp(cm.createdAt, lang)}
                        </span>
                      </div>
                      <p className="text-neutral-700 dark:text-neutral-300">{cm.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Create / Edit Project Modal */}
      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `${t.edit}: ${editing.title}` : t.projects.addProject}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>{t.projects.projectTitle}</label>
              <input
                required
                disabled={Boolean(editing && isEditorOnly)}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t.projects.type}</label>
              <select
                disabled={Boolean(editing && isEditorOnly)}
                value={projectType}
                onChange={(e) => setProjectType(e.target.value as ProjectType)}
                className={inputClass}
              >
                {ALL_PROJECT_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {t.projectTypes[pt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.projects.status}</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className={inputClass}>
                {ALL_PROJECT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {t.projectStatuses[ps]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.projects.priority}</label>
              <select
                disabled={Boolean(editing && isEditorOnly)}
                value={priority}
                onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                className={inputClass}
              >
                {(['low', 'medium', 'high', 'urgent'] as ProjectPriority[]).map((pr) => (
                  <option key={pr} value={pr}>
                    {t.priorities[pr]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.projects.client}</label>
              <select
                disabled={Boolean(editing && isEditorOnly)}
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className={inputClass}
              >
                <option value="">—</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.projects.editor}</label>
              <select
                disabled={Boolean(editing && isEditorOnly)}
                value={assignedEditorId}
                onChange={(e) => setAssignedEditorId(e.target.value)}
                className={inputClass}
              >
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
              <input
                disabled={Boolean(editing && isEditorOnly)}
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>
                {t.projects.progress}: {progress}%
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full accent-[#00E5FF]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>{t.projects.deliverableUrl}</label>
              <input
                type="url"
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
          </div>

          {!isEditorOnly && (
            <>
              <div>
                <label className={labelClass}>{t.comms.body}</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.projects.references}</label>
                <textarea rows={2} value={referencesText} onChange={(e) => setReferencesText(e.target.value)} className={inputClass} />
              </div>
            </>
          )}

          {/* Milestones Builder */}
          <div className="space-y-2 border-t border-neutral-200 dark:border-white/10 pt-3">
            <label className={labelClass}>{t.projects.milestones}</label>
            {milestones.map((m, i) => (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={m.completed}
                  onChange={(e) => {
                    const copy = [...milestones];
                    copy[i] = { ...m, completed: e.target.checked };
                    setMilestones(copy);
                  }}
                  className="accent-[#00E5FF] w-4 h-4"
                />
                <span className="flex-1">{m.title}</span>
                <button
                  type="button"
                  onClick={() => setMilestones(milestones.filter((_, idx) => idx !== i))}
                  className="text-rose-500 text-xs cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="text"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                placeholder="Add milestone..."
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMilestone.trim()) return;
                  setMilestones([
                    ...milestones,
                    { id: `m_${Date.now()}`, title: newMilestone.trim(), completed: false },
                  ]);
                  setNewMilestone('');
                }}
                className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                +
              </button>
            </div>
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
        message={t.projects.deleteConfirm}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
