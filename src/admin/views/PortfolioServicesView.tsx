import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { PortfolioCMSRecord, ServiceCMSRecord } from '../../types/admin';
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
  deletePortfolioItemRecord,
  deleteServiceRecord,
  logAuditEvent,
  savePortfolioItem,
  saveServiceItem,
} from '../../services/firestoreService';

interface PortfolioServicesProps {
  mode: 'portfolio' | 'services';
  lang: Language;
  t: AdminTranslations;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  canManage: boolean;
  canDeleteService: boolean;
  portfolio: PortfolioCMSRecord[];
  services: ServiceCMSRecord[];
}

export default function PortfolioServicesView({
  mode,
  lang,
  t,
  actorId,
  actorEmail,
  actorRole,
  canManage,
  canDeleteService,
  portfolio,
  services,
}: PortfolioServicesProps) {
  // PORTFOLIO STATE
  const [pfModalOpen, setPfModalOpen] = useState(false);
  const [editingPf, setEditingPf] = useState<PortfolioCMSRecord | null>(null);
  const [previewPf, setPreviewPf] = useState<PortfolioCMSRecord | null>(null);
  const [deletePfTarget, setDeletePfTarget] = useState<PortfolioCMSRecord | null>(null);

  const [pfTitle, setPfTitle] = useState('');
  const [pfTitleEn, setPfTitleEn] = useState('');
  const [pfEnglishTitle, setPfEnglishTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfDescEn, setPfDescEn] = useState('');
  const [pfCategory, setPfCategory] = useState<'youtube' | 'commercial' | 'shorts'>('youtube');
  const [pfVideoUrl, setPfVideoUrl] = useState('');
  const [pfThumbUrl, setPfThumbUrl] = useState('placeholder:tokyo-cyber');
  const [pfDuration, setPfDuration] = useState('01:30');
  const [pfTools, setPfTools] = useState('Premiere Pro, After Effects');
  const [pfPublished, setPfPublished] = useState(true);
  const [pfFeatured, setPfFeatured] = useState(false);
  const [pfScheduledAt, setPfScheduledAt] = useState('');

  // SERVICES STATE
  const [svModalOpen, setSvModalOpen] = useState(false);
  const [editingSv, setEditingSv] = useState<ServiceCMSRecord | null>(null);
  const [deleteSvTarget, setDeleteSvTarget] = useState<ServiceCMSRecord | null>(null);

  const [svNumber, setSvNumber] = useState('01');
  const [svTitle, setSvTitle] = useState('');
  const [svTitleEn, setSvTitleEn] = useState('');
  const [svEnglishTitle, setSvEnglishTitle] = useState('');
  const [svShortTag, setSvShortTag] = useState('');
  const [svDesc, setSvDesc] = useState('');
  const [svDescEn, setSvDescEn] = useState('');
  const [svVisualType, setSvVisualType] = useState<ServiceCMSRecord['visualType']>('longform');
  const [svAccent, setSvAccent] = useState<'cyan' | 'magenta'>('cyan');
  const [svPrice, setSvPrice] = useState('');
  const [svPromoPrice, setSvPromoPrice] = useState('');
  const [svCurrency, setSvCurrency] = useState('SAR');
  const [svDelivery, setSvDelivery] = useState('3–5 Days');
  const [svTier, setSvTier] = useState('Standard');
  const [svEnabled, setSvEnabled] = useState(true);
  const [svFeatured, setSvFeatured] = useState(false);
  const [svFeatures, setSvFeatures] = useState('');
  const [svFeaturesEn, setSvFeaturesEn] = useState('');
  const [svDeliverables, setSvDeliverables] = useState('');
  const [svDeliverablesEn, setSvDeliverablesEn] = useState('');

  const [saving, setSaving] = useState(false);

  // PORTFOLIO HANDLERS
  const openCreatePf = () => {
    setEditingPf(null);
    setPfTitle('');
    setPfTitleEn('');
    setPfEnglishTitle('');
    setPfDesc('');
    setPfDescEn('');
    setPfCategory('youtube');
    setPfVideoUrl('');
    setPfThumbUrl('placeholder:tokyo-cyber');
    setPfDuration('01:30');
    setPfTools('Premiere Pro, After Effects');
    setPfPublished(true);
    setPfFeatured(false);
    setPfScheduledAt('');
    setPfModalOpen(true);
  };

  const openEditPf = (item: PortfolioCMSRecord) => {
    setEditingPf(item);
    setPfTitle(item.title);
    setPfTitleEn(item.titleEn);
    setPfEnglishTitle(item.englishTitle || '');
    setPfDesc(item.description || '');
    setPfDescEn(item.descriptionEn || '');
    setPfCategory(item.category);
    setPfVideoUrl(item.videoUrl || '');
    setPfThumbUrl(item.thumbnailUrl || 'placeholder:tokyo-cyber');
    setPfDuration(item.duration || '01:00');
    setPfTools((item.softwareUsed || []).join(', '));
    setPfPublished(item.published);
    setPfFeatured(item.featured);
    setPfScheduledAt(item.scheduledAt || '');
    setPfModalOpen(true);
  };

  const handleSavePf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const id = await savePortfolioItem(
        actorId,
        {
          title: pfTitle,
          titleEn: pfTitleEn,
          englishTitle: pfEnglishTitle || pfTitleEn,
          description: pfDesc,
          descriptionEn: pfDescEn,
          category: pfCategory,
          videoUrl: pfVideoUrl || undefined,
          thumbnailUrl: pfThumbUrl,
          duration: pfDuration,
          softwareUsed: pfTools
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          client: editingPf?.client || 'f.cuts Studio',
          clientEn: editingPf?.clientEn || 'f.cuts Studio',
          date: editingPf?.date || '2027',
          published: pfPublished,
          featured: pfFeatured,
          scheduledAt: pfScheduledAt || undefined,
        },
        editingPf?.id
      );
      await logAuditEvent({
        eventType: editingPf ? 'portfolio_updated' : 'portfolio_created',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `portfolio_items/${id}`,
        summary: `${editingPf ? 'Updated' : 'Created'} portfolio item "${pfTitleEn}"`,
      });
      setPfModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const togglePfFlag = async (item: PortfolioCMSRecord, field: 'published' | 'featured') => {
    if (!canManage) return;
    await savePortfolioItem(actorId, { ...item, [field]: !item[field] }, item.id);
  };

  // SERVICES HANDLERS
  const openCreateSv = () => {
    setEditingSv(null);
    setSvNumber(String(services.length + 1).padStart(2, '0'));
    setSvTitle('');
    setSvTitleEn('');
    setSvEnglishTitle('');
    setSvShortTag('CREATIVE PRODUCTION');
    setSvDesc('');
    setSvDescEn('');
    setSvVisualType('longform');
    setSvAccent('cyan');
    setSvPrice('');
    setSvPromoPrice('');
    setSvCurrency('SAR');
    setSvDelivery('3–5 Days');
    setSvTier('Standard');
    setSvEnabled(true);
    setSvFeatured(false);
    setSvFeatures('');
    setSvFeaturesEn('');
    setSvDeliverables('');
    setSvDeliverablesEn('');
    setSvModalOpen(true);
  };

  const openEditSv = (s: ServiceCMSRecord) => {
    setEditingSv(s);
    setSvNumber(s.number);
    setSvTitle(s.title);
    setSvTitleEn(s.titleEn);
    setSvEnglishTitle(s.englishTitle);
    setSvShortTag(s.shortTag || '');
    setSvDesc(s.description || '');
    setSvDescEn(s.descriptionEn || '');
    setSvVisualType(s.visualType);
    setSvAccent(s.accent);
    setSvPrice(s.price != null ? String(s.price) : '');
    setSvPromoPrice(s.promoPrice != null ? String(s.promoPrice) : '');
    setSvCurrency(s.currency || 'SAR');
    setSvDelivery(s.deliveryEstimate || '');
    setSvTier(s.packageTier || '');
    setSvEnabled(s.enabled);
    setSvFeatured(Boolean(s.featured));
    setSvFeatures((s.features || []).join('\n'));
    setSvFeaturesEn((s.featuresEn || []).join('\n'));
    setSvDeliverables((s.deliverables || []).join('\n'));
    setSvDeliverablesEn((s.deliverablesEn || []).join('\n'));
    setSvModalOpen(true);
  };

  const handleSaveSv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const id = await saveServiceItem(
        actorId,
        {
          number: svNumber,
          title: svTitle,
          titleEn: svTitleEn,
          englishTitle: svEnglishTitle || svTitleEn,
          shortTag: svShortTag,
          category: svVisualType,
          description: svDesc,
          descriptionEn: svDescEn,
          visualType: svVisualType,
          accent: svAccent,
          price: svPrice ? Number(svPrice) : undefined,
          promoPrice: svPromoPrice ? Number(svPromoPrice) : undefined,
          currency: svCurrency,
          deliveryEstimate: svDelivery,
          packageTier: svTier,
          enabled: svEnabled,
          featured: svFeatured,
          features: svFeatures.split('\n').map((x) => x.trim()).filter(Boolean),
          featuresEn: svFeaturesEn.split('\n').map((x) => x.trim()).filter(Boolean),
          deliverables: svDeliverables.split('\n').map((x) => x.trim()).filter(Boolean),
          deliverablesEn: svDeliverablesEn.split('\n').map((x) => x.trim()).filter(Boolean),
        },
        editingSv?.id
      );
      await logAuditEvent({
        eventType: editingSv ? 'service_updated' : 'service_created',
        severity: 'info',
        actorId,
        actorEmail,
        actorRole,
        targetResource: `services/${id}`,
        summary: `${editingSv ? 'Updated' : 'Created'} service "${svEnglishTitle}"`,
      });
      setSvModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'portfolio') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.portfolio.title}</h2>
          {canManage && (
            <button
              type="button"
              onClick={openCreatePf}
              className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t.portfolio.addItem}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {portfolio.map((item) => (
            <React.Fragment key={item.id}>
              <AdminCard className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <StatusTag tone="blue" label={item.category.toUpperCase()} />
                  <div className="flex items-center gap-1.5">
                    {item.featured && <StatusTag tone="amber" label="FEATURED" />}
                    <StatusTag
                      tone={item.published ? 'emerald' : 'neutral'}
                      label={item.published ? 'PUBLISHED' : 'DRAFT'}
                    />
                  </div>
                </div>
                <h3 className="font-display font-bold text-sm sm:text-base">
                  {lang === 'ar' ? item.title : item.titleEn}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                  {lang === 'ar' ? item.description : item.descriptionEn}
                </p>
                <p className="text-[11px] font-mono text-neutral-500">
                  {item.duration || '—'} · {(item.softwareUsed || []).join(', ')}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewPf(item)}
                    className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                    title={t.portfolio.preview}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  {canManage && (
                    <>
                      <button
                        type="button"
                        onClick={() => togglePfFlag(item, 'published')}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-emerald-500 cursor-pointer"
                        title={t.portfolio.published}
                      >
                        {item.published ? <Eye className="w-3.5 h-3.5 text-emerald-500" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePfFlag(item, 'featured')}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-amber-500 cursor-pointer"
                        title={t.portfolio.featured}
                      >
                        <Star className={`w-3.5 h-3.5 ${item.featured ? 'text-amber-500 fill-amber-500' : ''}`} />
                      </button>
                    </>
                  )}
                </div>
                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPf(item)}
                      className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePfTarget(item)}
                      className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </AdminCard>
            </React.Fragment>
          ))}
        </div>

        {/* Live Video Preview Modal */}
        <ModalShell
          open={Boolean(previewPf)}
          onClose={() => setPreviewPf(null)}
          title={previewPf ? (lang === 'ar' ? previewPf.title : previewPf.titleEn) : ''}
        >
          {previewPf && (
            <div className="space-y-4">
              {previewPf.videoUrl ? (
                <video src={previewPf.videoUrl} controls className="w-full rounded-xl bg-black aspect-video" />
              ) : (
                <div className="p-8 rounded-xl bg-neutral-100 dark:bg-white/5 text-center text-xs text-neutral-500">
                  No video URL configured
                </div>
              )}
              <p className="text-xs text-neutral-600 dark:text-neutral-300">
                {lang === 'ar' ? previewPf.description : previewPf.descriptionEn}
              </p>
            </div>
          )}
        </ModalShell>

        {/* Create/Edit Portfolio Modal */}
        <ModalShell
          open={pfModalOpen}
          onClose={() => setPfModalOpen(false)}
          title={editingPf ? `${t.edit}: ${editingPf.titleEn}` : t.portfolio.addItem}
        >
          <form onSubmit={handleSavePf} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{t.portfolio.titleAr}</label>
                <input required type="text" value={pfTitle} onChange={(e) => setPfTitle(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.titleEn}</label>
                <input required type="text" value={pfTitleEn} onChange={(e) => setPfTitleEn(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>English Tagline</label>
                <input type="text" value={pfEnglishTitle} onChange={(e) => setPfEnglishTitle(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.category}</label>
                <select
                  value={pfCategory}
                  onChange={(e) => setPfCategory(e.target.value as 'youtube' | 'commercial' | 'shorts')}
                  className={inputClass}
                >
                  <option value="youtube">YouTube</option>
                  <option value="commercial">Commercial</option>
                  <option value="shorts">Shorts / Reels</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.videoUrl}</label>
                <input type="url" value={pfVideoUrl} onChange={(e) => setPfVideoUrl(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.thumbnailUrl}</label>
                <input type="text" value={pfThumbUrl} onChange={(e) => setPfThumbUrl(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.duration}</label>
                <input type="text" value={pfDuration} onChange={(e) => setPfDuration(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.portfolio.scheduledAt}</label>
                <input type="datetime-local" value={pfScheduledAt} onChange={(e) => setPfScheduledAt(e.target.value)} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>{t.portfolio.tools}</label>
                <input type="text" value={pfTools} onChange={(e) => setPfTools(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Description (AR)</label>
              <textarea rows={2} value={pfDesc} onChange={(e) => setPfDesc(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Description (EN)</label>
              <textarea rows={2} value={pfDescEn} onChange={(e) => setPfDescEn(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-wrap gap-6 text-xs font-semibold">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={pfPublished} onChange={(e) => setPfPublished(e.target.checked)} className="accent-[#00E5FF] w-4 h-4" />
                <span>{t.portfolio.published}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={pfFeatured} onChange={(e) => setPfFeatured(e.target.checked)} className="accent-amber-500 w-4 h-4" />
                <span>{t.portfolio.featured}</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPfModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
              >
                {saving ? t.loading : t.save}
              </button>
            </div>
          </form>
        </ModalShell>

        <ConfirmDialog
          open={Boolean(deletePfTarget)}
          title={t.delete}
          message={t.portfolio.deleteConfirm}
          confirmLabel={t.delete}
          cancelLabel={t.cancel}
          onConfirm={async () => {
            if (!deletePfTarget) return;
            await deletePortfolioItemRecord(deletePfTarget.id);
            await logAuditEvent({
              eventType: 'portfolio_deleted',
              severity: 'warning',
              actorId,
              actorEmail,
              actorRole,
              targetResource: `portfolio_items/${deletePfTarget.id}`,
              summary: `Deleted portfolio item "${deletePfTarget.titleEn}"`,
            });
            setDeletePfTarget(null);
          }}
          onCancel={() => setDeletePfTarget(null)}
        />
      </div>
    );
  }

  // SERVICES & PRICING MODE
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t.services.title}</h2>
        {canManage && (
          <button
            type="button"
            onClick={openCreateSv}
            className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t.services.addService}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((srv) => (
          <React.Fragment key={srv.id}>
            <AdminCard className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#007D91] dark:text-[#00E5FF]">
                  {srv.number} · {srv.packageTier || srv.visualType}
                </span>
                <div className="flex items-center gap-1.5">
                  {srv.featured && <StatusTag tone="amber" label="FEATURED" />}
                  <StatusTag tone={srv.enabled ? 'emerald' : 'neutral'} label={srv.enabled ? 'ENABLED' : 'HIDDEN'} />
                </div>
              </div>
              <h3 className="font-display font-bold text-base">{srv.englishTitle}</h3>
              <p className="text-xs font-semibold text-neutral-500">{lang === 'ar' ? srv.title : srv.titleEn}</p>
              <div className="flex flex-wrap items-baseline gap-3 pt-1 font-mono">
                {srv.promoPrice != null ? (
                  <>
                    <span className="text-lg font-extrabold text-[#007D91] dark:text-[#00E5FF]">
                      {srv.promoPrice.toLocaleString()} {srv.currency || 'SAR'}
                    </span>
                    {srv.price != null && (
                      <span className="text-xs line-through text-neutral-400">
                        {srv.price.toLocaleString()} {srv.currency || 'SAR'}
                      </span>
                    )}
                  </>
                ) : srv.price != null ? (
                  <span className="text-lg font-extrabold">
                    {srv.price.toLocaleString()} {srv.currency || 'SAR'}
                  </span>
                ) : (
                  <span className="text-xs text-neutral-500">Custom Quote</span>
                )}
                {srv.deliveryEstimate && (
                  <span className="text-[11px] text-neutral-500">· {srv.deliveryEstimate}</span>
                )}
              </div>
            </div>

            {canManage && (
              <div className="pt-3 border-t border-neutral-200 dark:border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => saveServiceItem(actorId, { ...srv, enabled: !srv.enabled }, srv.id)}
                  className="text-xs font-bold text-neutral-500 hover:text-[#00E5FF] cursor-pointer"
                >
                  {srv.enabled ? 'Disable' : 'Enable'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditSv(srv)}
                    className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-[#00E5FF] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {canDeleteService && (
                    <button
                      type="button"
                      onClick={() => setDeleteSvTarget(srv)}
                      className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/15 hover:border-rose-500 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </AdminCard>
          </React.Fragment>
        ))}
      </div>

      {/* Create/Edit Service Modal */}
      <ModalShell
        open={svModalOpen}
        onClose={() => setSvModalOpen(false)}
        title={editingSv ? `${t.edit}: ${editingSv.englishTitle}` : t.services.addService}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveSv} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Order #</label>
              <input required type="text" value={svNumber} onChange={(e) => setSvNumber(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Visual Type</label>
              <select
                value={svVisualType}
                onChange={(e) => setSvVisualType(e.target.value as ServiceCMSRecord['visualType'])}
                className={inputClass}
              >
                <option value="longform">longform</option>
                <option value="shortform">shortform</option>
                <option value="cinematic">cinematic</option>
                <option value="aivideo">aivideo</option>
                <option value="color">color</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Accent</label>
              <select value={svAccent} onChange={(e) => setSvAccent(e.target.value as 'cyan' | 'magenta')} className={inputClass}>
                <option value="cyan">Cyan</option>
                <option value="magenta">Magenta</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Display English Title</label>
              <input required type="text" value={svEnglishTitle} onChange={(e) => setSvEnglishTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Short Tag</label>
              <input type="text" value={svShortTag} onChange={(e) => setSvShortTag(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.portfolio.titleAr}</label>
              <input required type="text" value={svTitle} onChange={(e) => setSvTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.portfolio.titleEn}</label>
              <input required type="text" value={svTitleEn} onChange={(e) => setSvTitleEn(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.services.price}</label>
              <input type="number" min={0} value={svPrice} onChange={(e) => setSvPrice(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.services.promoPrice}</label>
              <input type="number" min={0} value={svPromoPrice} onChange={(e) => setSvPromoPrice(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.services.currency}</label>
              <input type="text" value={svCurrency} onChange={(e) => setSvCurrency(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{t.services.deliveryEstimate}</label>
              <input type="text" value={svDelivery} onChange={(e) => setSvDelivery(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Description (AR)</label>
              <textarea rows={2} value={svDesc} onChange={(e) => setSvDesc(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Description (EN)</label>
              <textarea rows={2} value={svDescEn} onChange={(e) => setSvDescEn(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Features AR (1 per line)</label>
              <textarea rows={3} value={svFeatures} onChange={(e) => setSvFeatures(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Features EN (1 per line)</label>
              <textarea rows={3} value={svFeaturesEn} onChange={(e) => setSvFeaturesEn(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Deliverables AR (1 per line)</label>
              <textarea rows={2} value={svDeliverables} onChange={(e) => setSvDeliverables(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Deliverables EN (1 per line)</label>
              <textarea rows={2} value={svDeliverablesEn} onChange={(e) => setSvDeliverablesEn(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="flex gap-6 text-xs font-semibold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={svEnabled} onChange={(e) => setSvEnabled(e.target.checked)} className="accent-[#00E5FF] w-4 h-4" />
              <span>{t.services.enabled}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={svFeatured} onChange={(e) => setSvFeatured(e.target.checked)} className="accent-amber-500 w-4 h-4" />
              <span>{t.services.featured}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSvModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-bold cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#00E5FF] text-[#050505] text-xs font-extrabold cursor-pointer"
            >
              {saving ? t.loading : t.save}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteSvTarget)}
        title={t.delete}
        message={t.services.deleteConfirm}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={async () => {
          if (!deleteSvTarget) return;
          await deleteServiceRecord(deleteSvTarget.id);
          await logAuditEvent({
            eventType: 'service_deleted',
            severity: 'warning',
            actorId,
            actorEmail,
            actorRole,
            targetResource: `services/${deleteSvTarget.id}`,
            summary: `Deleted service "${deleteSvTarget.englishTitle}"`,
          });
          setDeleteSvTarget(null);
        }}
        onCancel={() => setDeleteSvTarget(null)}
      />
    </div>
  );
}
