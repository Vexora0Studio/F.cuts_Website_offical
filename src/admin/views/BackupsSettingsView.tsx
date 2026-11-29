import React, { useEffect, useState } from 'react';
import { CheckCircle2, DatabaseBackup, Download, RotateCcw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { BackupRecord, SiteSettingsRecord, formatTimestamp } from '../../types/admin';
import { AdminTranslations } from '../adminTranslations';
import { Language } from '../../types';
import {
  AdminCard,
  ConfirmDialog,
  StatusTag,
  downloadJson,
  inputClass,
  labelClass,
} from '../components/AdminUI';
import {
  createVerifiedBackup,
  deleteBackupRecord,
  logAuditEvent,
  restoreBackupSnapshot,
  saveSiteSettings,
  sha256Hex,
} from '../../services/firestoreService';
import { contactInfo } from '../../data';
import { translations } from '../../translations';

interface BackupsSettingsProps {
  mode: 'backups' | 'settings';
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  backups: BackupRecord[];
  siteSettings: SiteSettingsRecord | null;
}

export default function BackupsSettingsView({
  mode,
  lang,
  t,
  actorId,
  actorEmail,
  actorRole,
  isAdmin,
  isSuperAdmin,
  backups,
  siteSettings,
}: BackupsSettingsProps) {
  // BACKUP STATE
  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<BackupRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BackupRecord | null>(null);

  // SETTINGS STATE
  const [brandName, setBrandName] = useState(siteSettings?.brandName || contactInfo.brandName);
  const [siteTitle, setSiteTitle] = useState(siteSettings?.siteTitle || translations.ar.meta.title);
  const [siteTitleEn, setSiteTitleEn] = useState(siteSettings?.siteTitleEn || translations.en.meta.title);
  const [siteDescription, setSiteDescription] = useState(siteSettings?.siteDescription || '');
  const [siteDescriptionEn, setSiteDescriptionEn] = useState(siteSettings?.siteDescriptionEn || '');
  const [email, setEmail] = useState(siteSettings?.email ?? contactInfo.email);
  const [phone, setPhone] = useState(siteSettings?.phone ?? contactInfo.phone);
  const [whatsapp, setWhatsapp] = useState(siteSettings?.whatsapp ?? contactInfo.whatsapp);
  const [instagram, setInstagram] = useState(siteSettings?.instagram ?? contactInfo.instagram);
  const [tiktok, setTiktok] = useState(siteSettings?.tiktok ?? contactInfo.tiktok);
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(siteSettings?.maintenanceMode));
  const [seoKeywords, setSeoKeywords] = useState(siteSettings?.seoKeywords || '');
  const [analyticsMeasurementId, setAnalyticsMeasurementId] = useState(siteSettings?.analyticsMeasurementId || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!siteSettings) return;
    setBrandName(siteSettings.brandName);
    setSiteTitle(siteSettings.siteTitle);
    setSiteTitleEn(siteSettings.siteTitleEn);
    setSiteDescription(siteSettings.siteDescription || '');
    setSiteDescriptionEn(siteSettings.siteDescriptionEn || '');
    setEmail(siteSettings.email || '');
    setPhone(siteSettings.phone || '');
    setWhatsapp(siteSettings.whatsapp || '');
    setInstagram(siteSettings.instagram || '');
    setTiktok(siteSettings.tiktok || '');
    setMaintenanceMode(Boolean(siteSettings.maintenanceMode));
    setSeoKeywords(siteSettings.seoKeywords || '');
    setAnalyticsMeasurementId(siteSettings.analyticsMeasurementId || '');
  }, [siteSettings]);

  if (mode === 'backups') {
    const handleCreateBackup = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!isAdmin || creating) return;
      setCreating(true);
      setBackupNotice(null);
      try {
        const created = await createVerifiedBackup(
          actorId,
          actorEmail,
          label || `Studio Backup ${new Date().toISOString().slice(0, 10)}`
        );
        await logAuditEvent({
          eventType: 'backup_created',
          severity: 'info',
          actorId,
          actorEmail,
          actorRole,
          targetResource: `backups/${created.id}`,
          summary: `Created verified SHA-256 backup "${created.label}" (${created.sizeBytes} bytes)`,
        });
        setLabel('');
        setBackupNotice(`SHA-256 verified: ${created.checksum.slice(0, 16)}...`);
      } catch (err) {
        setBackupNotice(err instanceof Error ? err.message : 'Backup creation failed');
      } finally {
        setCreating(false);
      }
    };

    const handleVerify = async (b: BackupRecord) => {
      if (!b.snapshotJson) {
        setBackupNotice('No snapshot payload stored.');
        return;
      }
      const actual = await sha256Hex(b.snapshotJson);
      setBackupNotice(
        actual === b.checksum
          ? `Integrity OK: ${actual.slice(0, 18)}...`
          : `Integrity mismatch! Expected ${b.checksum.slice(0, 12)}, got ${actual.slice(0, 12)}`
      );
    };

    return (
      <div className="space-y-6">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.backups.title}</h2>

        {isAdmin && (
          <AdminCard className="p-5">
            <form onSubmit={handleCreateBackup} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={t.backups.labelPlaceholder}
                className={`${inputClass} flex-1`}
              />
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <DatabaseBackup className="w-4 h-4" />
                <span>{creating ? t.loading : t.backups.createBackup}</span>
              </button>
            </form>
            {backupNotice && (
              <p className="mt-3 text-xs font-mono text-[#007D91] dark:text-[#00E5FF]">{backupNotice}</p>
            )}
          </AdminCard>
        )}

        <AdminCard className="divide-y divide-neutral-100 dark:divide-white/5">
          {backups.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500">{t.backups.empty}</div>
          ) : (
            backups.map((b) => (
              <div key={b.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusTag tone={b.status === 'restored' ? 'amber' : 'emerald'} label={b.status.toUpperCase()} />
                    <span className="font-bold text-sm">{b.label}</span>
                  </div>
                  <p className="text-[11px] font-mono text-neutral-500 break-all">
                    {t.backups.checksum}: {b.checksum}
                  </p>
                  <p className="text-[11px] font-mono text-neutral-500">
                    {t.backups.size}: {(b.sizeBytes / 1024).toFixed(1)} KB · {b.createdByEmail} ·{' '}
                    {formatTimestamp(b.createdAt, lang)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleVerify(b)}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{t.backups.verifyChecksum}</span>
                  </button>
                  {b.snapshotJson && (
                    <button
                      type="button"
                      onClick={() => downloadJson(`${b.id}.json`, JSON.parse(b.snapshotJson!))}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#00E5FF] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.exportJson}</span>
                    </button>
                  )}
                  {isSuperAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(b)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.backups.restoreBackup}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </AdminCard>

        <ConfirmDialog
          open={Boolean(restoreTarget)}
          title={t.backups.restoreConfirmTitle}
          message={t.backups.restoreConfirmBody}
          confirmLabel={t.backups.restoreBackup}
          cancelLabel={t.cancel}
          requireDoubleConfirm
          onConfirm={async () => {
            if (!restoreTarget) return;
            const count = await restoreBackupSnapshot(restoreTarget, actorId, actorEmail);
            setBackupNotice(`Restored ${count} records cleanly.`);
            setRestoreTarget(null);
          }}
          onCancel={() => setRestoreTarget(null)}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title={t.delete}
          message="Permanently delete this backup snapshot?"
          confirmLabel={t.delete}
          cancelLabel={t.cancel}
          onConfirm={async () => {
            if (!deleteTarget) return;
            await deleteBackupRecord(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    );
  }

  // GLOBAL WEBSITE SETTINGS
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || savingSettings) return;
    setSavingSettings(true);
    setSavedNotice(false);
    try {
      await saveSiteSettings(actorId, {
        brandName,
        siteTitle,
        siteTitleEn,
        siteDescription,
        siteDescriptionEn,
        logoUrl: contactInfo.logoPath,
        email,
        phone,
        whatsapp,
        instagram,
        tiktok,
        defaultLanguage: lang,
        defaultTheme: 'dark',
        maintenanceMode,
        seoKeywords,
        analyticsMeasurementId,
        emailNotifications: true,
      });
      await logAuditEvent({
        eventType: 'site_settings_updated',
        severity: maintenanceMode ? 'warning' : 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: 'site_settings/global',
        summary: `Updated global site settings (maintenanceMode=${maintenanceMode})`,
      });
      setSavedNotice(true);
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.settings.title}</h2>

      <AdminCard className="p-6">
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{t.settings.brandName}</label>
              <input required disabled={!isAdmin} type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.analyticsId}</label>
              <input disabled={!isAdmin} type="text" value={analyticsMeasurementId} onChange={(e) => setAnalyticsMeasurementId(e.target.value)} placeholder="G-XXXXXXXXXX" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.siteTitleAr}</label>
              <input required disabled={!isAdmin} type="text" value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.siteTitleEn}</label>
              <input required disabled={!isAdmin} type="text" value={siteTitleEn} onChange={(e) => setSiteTitleEn(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.siteDescAr}</label>
              <textarea disabled={!isAdmin} rows={2} value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.siteDescEn}</label>
              <textarea disabled={!isAdmin} rows={2} value={siteDescriptionEn} onChange={(e) => setSiteDescriptionEn(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.email}</label>
              <input disabled={!isAdmin} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.phone}</label>
              <input disabled={!isAdmin} type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.whatsapp}</label>
              <input disabled={!isAdmin} type="text" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.seoKeywords}</label>
              <input disabled={!isAdmin} type="text" value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.instagram}</label>
              <input disabled={!isAdmin} type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.settings.tiktok}</label>
              <input disabled={!isAdmin} type="url" value={tiktok} onChange={(e) => setTiktok(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 space-y-1.5">
            <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold cursor-pointer">
              <input
                disabled={!isAdmin}
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
              <span>{t.settings.maintenanceMode}</span>
            </label>
            <p className="text-xs text-neutral-600 dark:text-neutral-300">{t.settings.maintenanceWarn}</p>
          </div>

          {savedNotice && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.settings.savedNotice}</span>
            </p>
          )}

          {isAdmin && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingSettings ? t.loading : t.save}</span>
              </button>
            </div>
          )}
        </form>
      </AdminCard>
    </div>
  );
}
