import React, { useMemo, useState } from 'react';
import { BellRing, MailCheck, Plus, ShieldAlert, Trash2, UserPlus, PowerOff } from 'lucide-react';
import {
  ALL_STAFF_ROLES,
  AdminSessionRecord,
  AuditLogRecord,
  MessageRecord,
  ProjectRecord,
  ROLE_PERMISSIONS,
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
  deleteMessageRecord,
  deleteTeamInvite,
  logAuditEvent,
  pushAdminNotification,
  revokeAdminSession,
  saveMessageRecord,
  saveTeamInvite,
  updateTeamMemberRecord,
} from '../../services/firestoreService';

interface TeamSecurityCommsProps {
  mode: 'team' | 'comms' | 'security';
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorName: string;
  actorRole: StaffRole;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  activeSessionId: string | null;
  team: TeamMemberRecord[];
  invites: TeamMemberRecord[];
  projects: ProjectRecord[];
  messages: MessageRecord[];
  sessions: AdminSessionRecord[];
  auditLogs: AuditLogRecord[];
}

export default function TeamSecurityCommsView({
  mode,
  lang,
  t,
  actorId,
  actorEmail,
  actorName,
  actorRole,
  isAdmin,
  isSuperAdmin,
  activeSessionId,
  team,
  invites,
  projects,
  messages,
  sessions,
  auditLogs,
}: TeamSecurityCommsProps) {
  // TEAM STATE
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('video_editor');
  const [inviteSaving, setInviteSaving] = useState(false);

  // COMMS STATE
  const [channelFilter, setChannelFilter] = useState<'all' | MessageRecord['channel']>('all');
  const [msgOpen, setMsgOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [msgSender, setMsgSender] = useState(actorName);
  const [msgEmail, setMsgEmail] = useState(actorEmail);
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgChannel, setMsgChannel] = useState<MessageRecord['channel']>('inquiry');
  const [msgPriority, setMsgPriority] = useState<'normal' | 'high'>('normal');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifCategory, setNotifCategory] = useState<'system' | 'project' | 'order' | 'security'>('system');

  // SECURITY STATE
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditLogRecord['severity']>('all');
  const [revokeTarget, setRevokeTarget] = useState<AdminSessionRecord | null>(null);

  const filteredMessages = useMemo(
    () => messages.filter((m) => channelFilter === 'all' || m.channel === channelFilter),
    [messages, channelFilter]
  );

  const filteredAudit = useMemo(
    () => auditLogs.filter((l) => severityFilter === 'all' || l.severity === severityFilter),
    [auditLogs, severityFilter]
  );

  const availableRolesForAssignment = isSuperAdmin
    ? ALL_STAFF_ROLES
    : ALL_STAFF_ROLES.filter((r) => r !== 'super_admin');

  if (mode === 'team') {
    const handleCreateInvite = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!isAdmin || inviteSaving) return;
      setInviteSaving(true);
      try {
        const emailKey = await saveTeamInvite(actorId, {
          email: inviteEmail,
          fullName: inviteName,
          role: inviteRole,
          permissions: ROLE_PERMISSIONS[inviteRole],
          active: true,
        });
        await logAuditEvent({
          eventType: 'team_invite_created',
          severity: 'info',
          actorId,
          actorEmail,
          actorRole,
          targetResource: `team_invites/${emailKey}`,
          summary: `Invited ${emailKey} as ${inviteRole}`,
        });
        setInviteOpen(false);
        setInviteEmail('');
        setInviteName('');
      } finally {
        setInviteSaving(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.team.title}</h2>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.team.inviteStaff}</span>
            </button>
          )}
        </div>

        {/* Active Staff Directory */}
        <AdminCard className="p-6 space-y-4">
          <h3 className="font-display font-bold text-sm sm:text-base">{t.team.activeDirectory}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-start">
              <thead className="bg-neutral-50 dark:bg-white/5 border-b border-neutral-200 dark:border-white/10 text-[11px] uppercase text-neutral-500 font-mono">
                <tr>
                  <th className="px-4 py-3 text-start">{t.team.fullName}</th>
                  <th className="px-4 py-3 text-start">{t.team.role}</th>
                  <th className="px-4 py-3 text-start">{t.team.workload}</th>
                  <th className="px-4 py-3 text-start">{t.team.active}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                {team.map((member) => {
                  const uid = member.uid || member.id;
                  const workload = projects.filter(
                    (p) => p.assignedEditorId === uid && !['completed', 'cancelled'].includes(p.status)
                  ).length;
                  const lockedSuper = member.role === 'super_admin' && !isSuperAdmin;

                  return (
                    <tr key={member.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-bold">{member.fullName}</p>
                        <p className="text-[11px] font-mono text-neutral-500">{member.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {isAdmin && !lockedSuper && uid !== actorId ? (
                          <select
                            value={member.role}
                            onChange={async (e) => {
                              const nextRole = e.target.value as StaffRole;
                              await updateTeamMemberRecord(member.id, {
                                role: nextRole,
                                permissions: ROLE_PERMISSIONS[nextRole],
                              });
                              await logAuditEvent({
                                eventType: 'team_role_changed',
                                severity: 'warning',
                                actorId,
                                actorEmail,
                                actorRole,
                                targetResource: `team_members/${member.id}`,
                                summary: `Changed ${member.email} role -> ${nextRole}`,
                              });
                            }}
                            className={`${inputClass} py-1 max-w-[200px]`}
                          >
                            {availableRolesForAssignment.map((r) => (
                              <option key={r} value={r}>
                                {t.roles[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusTag tone="cyan" label={t.roles[member.role]} />
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold tabular-nums">{workload}</td>
                      <td className="px-4 py-3.5">
                        {isAdmin && !lockedSuper && uid !== actorId ? (
                          <button
                            type="button"
                            onClick={() => updateTeamMemberRecord(member.id, { active: !member.active })}
                            className="cursor-pointer"
                          >
                            <StatusTag
                              tone={member.active ? 'emerald' : 'rose'}
                              label={member.active ? 'ACTIVE' : 'DISABLED'}
                            />
                          </button>
                        ) : (
                          <StatusTag
                            tone={member.active ? 'emerald' : 'rose'}
                            label={member.active ? 'ACTIVE' : 'DISABLED'}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AdminCard>

        {/* Pending Email Invites */}
        {isAdmin && (
          <AdminCard className="p-6 space-y-4">
            <h3 className="font-display font-bold text-sm sm:text-base">{t.team.pendingInvites}</h3>
            {invites.length === 0 ? (
              <p className="text-xs text-neutral-500">—</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-white/10 flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold">{inv.fullName}</p>
                      <p className="font-mono text-[11px] text-neutral-500">{inv.email}</p>
                      <div className="mt-2">
                        <StatusTag tone="blue" label={t.roles[inv.role]} />
                      </div>
                    </div>
                    {(inv.role !== 'super_admin' || isSuperAdmin) && (
                      <button
                        type="button"
                        onClick={() => deleteTeamInvite(inv.id)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        )}

        {/* 8-Role Permission Matrix */}
        <AdminCard className="p-6 space-y-4">
          <h3 className="font-display font-bold text-sm sm:text-base">{t.team.permissionMatrix}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {ALL_STAFF_ROLES.map((r) => (
              <div
                key={r}
                className="p-4 rounded-xl bg-neutral-50 dark:bg-[#050505] border border-neutral-200 dark:border-white/10 space-y-2"
              >
                <p className="font-bold text-xs text-[#007D91] dark:text-[#00E5FF]">{t.roles[r]}</p>
                <p className="text-[11px] font-mono text-neutral-500 leading-relaxed">
                  {ROLE_PERMISSIONS[r].join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </AdminCard>

        <ModalShell open={inviteOpen} onClose={() => setInviteOpen(false)} title={t.team.inviteStaff} maxWidth="max-w-md">
          <form onSubmit={handleCreateInvite} className="space-y-4">
            <div>
              <label className={labelClass}>{t.team.fullName}</label>
              <input required type="text" value={inviteName} onChange={(e) => setInviteName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.team.email}</label>
              <input required type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.team.role}</label>
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as StaffRole)} className={inputClass}>
                {availableRolesForAssignment.map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={inviteSaving}
                className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
              >
                {inviteSaving ? t.loading : t.create}
              </button>
            </div>
          </form>
        </ModalShell>
      </div>
    );
  }

  if (mode === 'comms') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.comms.title}</h2>
          {actorRole !== 'viewer' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-white/15 hover:border-[#00E5FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>{t.comms.sendNotification}</span>
              </button>
              <button
                type="button"
                onClick={() => setMsgOpen(true)}
                className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.comms.newMessage}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'inquiry', 'support', 'internal', 'project'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                channelFilter === ch
                  ? 'bg-[#00E5FF] text-[#050505] border-[#00E5FF]'
                  : 'border-neutral-200 dark:border-white/15'
              }`}
            >
              {ch.toUpperCase()}
            </button>
          ))}
        </div>

        <AdminCard className="divide-y divide-neutral-100 dark:divide-white/5">
          {filteredMessages.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500">{t.comms.empty}</div>
          ) : (
            filteredMessages.map((msg) => (
              <div key={msg.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusTag
                      tone={msg.status === 'unread' ? 'cyan' : msg.status === 'replied' ? 'emerald' : 'neutral'}
                      label={msg.status.toUpperCase()}
                    />
                    <StatusTag tone="blue" label={msg.channel.toUpperCase()} />
                    <span className="font-bold text-sm">{msg.subject}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">{msg.body}</p>
                  <p className="text-[11px] font-mono text-neutral-500">
                    {msg.senderName} {msg.senderEmail ? `(${msg.senderEmail})` : ''} · {formatTimestamp(msg.createdAt, lang)}
                  </p>
                </div>
                {actorRole !== 'viewer' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={msg.status}
                      onChange={(e) =>
                        saveMessageRecord(
                          actorId,
                          { ...msg, status: e.target.value as MessageRecord['status'] },
                          msg.id
                        )
                      }
                      className={`${inputClass} py-1 w-32`}
                    >
                      <option value="unread">unread</option>
                      <option value="read">read</option>
                      <option value="replied">replied</option>
                      <option value="archived">archived</option>
                    </select>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteMessageRecord(msg.id)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </AdminCard>

        <ModalShell open={msgOpen} onClose={() => setMsgOpen(false)} title={t.comms.newMessage}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveMessageRecord(actorId, {
                senderName: msgSender,
                senderEmail: msgEmail,
                subject: msgSubject,
                body: msgBody,
                channel: msgChannel,
                status: 'unread',
                priority: msgPriority,
              });
              setMsgOpen(false);
              setMsgSubject('');
              setMsgBody('');
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{t.comms.sender}</label>
                <input required type="text" value={msgSender} onChange={(e) => setMsgSender(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.crm.email}</label>
                <input type="email" value={msgEmail} onChange={(e) => setMsgEmail(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.comms.channel}</label>
                <select
                  value={msgChannel}
                  onChange={(e) => setMsgChannel(e.target.value as MessageRecord['channel'])}
                  className={inputClass}
                >
                  <option value="inquiry">Inquiry</option>
                  <option value="support">Support Ticket</option>
                  <option value="internal">Internal Note</option>
                  <option value="project">Project Discussion</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t.projects.priority}</label>
                <select
                  value={msgPriority}
                  onChange={(e) => setMsgPriority(e.target.value as 'normal' | 'high')}
                  className={inputClass}
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>{t.comms.subject}</label>
              <input required type="text" value={msgSubject} onChange={(e) => setMsgSubject(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.comms.body}</label>
              <textarea required rows={3} value={msgBody} onChange={(e) => setMsgBody(e.target.value)} className={inputClass} />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer">
                {t.create}
              </button>
            </div>
          </form>
        </ModalShell>

        <ModalShell open={notifOpen} onClose={() => setNotifOpen(false)} title={t.comms.sendNotification} maxWidth="max-w-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await pushAdminNotification({
                title: notifTitle,
                titleEn: notifTitle,
                body: notifBody,
                bodyEn: notifBody,
                category: notifCategory,
                createdBy: actorId,
              });
              setNotifOpen(false);
              setNotifTitle('');
              setNotifBody('');
            }}
            className="space-y-4"
          >
            <div>
              <label className={labelClass}>{t.comms.subject}</label>
              <input required type="text" value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.comms.channel}</label>
              <select
                value={notifCategory}
                onChange={(e) => setNotifCategory(e.target.value as 'system' | 'project' | 'order' | 'security')}
                className={inputClass}
              >
                <option value="system">System</option>
                <option value="project">Project</option>
                <option value="order">Order</option>
                <option value="security">Security</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>{t.comms.body}</label>
              <textarea rows={2} value={notifBody} onChange={(e) => setNotifBody(e.target.value)} className={inputClass} />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer">
                <MailCheck className="w-3.5 h-3.5 inline me-1" />
                {t.create}
              </button>
            </div>
          </form>
        </ModalShell>
      </div>
    );
  }

  // SECURITY & AUDIT CENTER
  return (
    <div className="space-y-6">
      <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.security.title}</h2>

      {/* Active Sessions */}
      <AdminCard className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-sm sm:text-base">{t.security.sessionsTitle}</h3>
          <span className="font-mono text-xs text-neutral-500">{sessions.length} total</span>
        </div>

        {sessions.length === 0 ? (
          <p className="text-xs text-neutral-500">{t.security.noSessions}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-neutral-50 dark:bg-white/5 border-b border-neutral-200 dark:border-white/10 font-mono text-[11px] uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3 text-start">User</th>
                  <th className="px-4 py-3 text-start">Role</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-start">Last Seen</th>
                  <th className="px-4 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                {sessions.map((sess) => (
                  <tr key={sess.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold font-mono">
                        {sess.email} {sess.id === activeSessionId ? '(Current)' : ''}
                      </p>
                      <p className="text-[10px] text-neutral-500 truncate max-w-xs">{sess.userAgent || 'Browser'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono">{sess.role}</td>
                    <td className="px-4 py-3">
                      <StatusTag tone={sess.status === 'active' ? 'emerald' : 'rose'} label={sess.status.toUpperCase()} />
                    </td>
                    <td className="px-4 py-3 font-mono">{formatTimestamp(sess.lastSeenAt, lang)}</td>
                    <td className="px-4 py-3 text-end">
                      {isAdmin && sess.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(sess)}
                          className="px-3 py-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PowerOff className="w-3 h-3" />
                          <span>{t.security.revokeSession}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Immutable Audit Log */}
      <AdminCard className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#00E5FF]" />
            <h3 className="font-display font-bold text-sm sm:text-base">{t.security.auditTitle}</h3>
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | AuditLogRecord['severity'])}
            className={`${inputClass} sm:w-44`}
          >
            <option value="all">{t.security.severityFilter}: All</option>
            <option value="info">info</option>
            <option value="warning">warning</option>
            <option value="critical">critical</option>
          </select>
        </div>

        {filteredAudit.length === 0 ? (
          <p className="text-xs text-neutral-500 py-8 text-center">{t.security.noAudit}</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-white/5 max-h-[460px] overflow-y-auto">
            {filteredAudit.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusTag
                      tone={log.severity === 'critical' ? 'rose' : log.severity === 'warning' ? 'amber' : 'neutral'}
                      label={log.severity.toUpperCase()}
                    />
                    <span className="font-mono font-bold text-[#007D91] dark:text-[#00E5FF]">{log.eventType}</span>
                    <span className="font-mono text-neutral-500">{log.actorEmail}</span>
                  </div>
                  <p className="text-neutral-700 dark:text-neutral-300">{log.summary}</p>
                </div>
                <span className="font-mono text-[10px] text-neutral-500 shrink-0">
                  {formatTimestamp(log.createdAt, lang)}
                </span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={t.security.revokeSession}
        message={t.security.revokeConfirm}
        confirmLabel={t.security.revokeSession}
        cancelLabel={t.cancel}
        onConfirm={async () => {
          if (!revokeTarget) return;
          await revokeAdminSession(revokeTarget.id, actorId);
          await logAuditEvent({
            eventType: 'session_revoked',
            severity: 'critical',
            actorId,
            actorEmail,
            actorRole,
            targetResource: `admin_sessions/${revokeTarget.id}`,
            summary: `Revoked active session for ${revokeTarget.email}`,
          });
          setRevokeTarget(null);
        }}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}
