import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PortfolioItem, Service } from '../types';
import {
  contactInfo as defaultContact,
  portfolioItems as defaultPortfolio,
  services as defaultServices,
} from '../data';
import { PortfolioCMSRecord, ServiceCMSRecord, SiteSettingsRecord } from '../types/admin';
import { useLanguage } from './LanguageContext';

export interface LiveStudioSettings {
  brandName: string;
  siteTitle: string;
  siteTitleEn: string;
  siteDescription: string;
  siteDescriptionEn: string;
  logoUrl: string;
  email: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  maintenanceMode: boolean;
}

interface StudioDataContextValue {
  services: Service[];
  portfolioItems: PortfolioItem[];
  siteSettings: LiveStudioSettings;
  isLiveSynced: boolean;
}

const defaultLiveSettings: LiveStudioSettings = {
  brandName: defaultContact.brandName,
  siteTitle: 'f.cuts – استوديو المونتاج الإبداعي والإنتاج بالذكاء الاصطناعي',
  siteTitleEn: 'f.cuts – Creative Video Editing & AI Production Studio',
  siteDescription: '',
  siteDescriptionEn: '',
  logoUrl: defaultContact.logoPath,
  email: defaultContact.email,
  phone: defaultContact.phone,
  whatsapp: defaultContact.whatsapp,
  instagram: defaultContact.instagram,
  tiktok: defaultContact.tiktok,
  maintenanceMode: false,
};

const StudioDataContext = createContext<StudioDataContextValue>({
  services: defaultServices,
  portfolioItems: defaultPortfolio,
  siteSettings: defaultLiveSettings,
  isLiveSynced: false,
});

export function StudioDataProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();
  const [liveServices, setLiveServices] = useState<Service[] | null>(null);
  const [livePortfolio, setLivePortfolio] = useState<PortfolioItem[] | null>(null);
  const [liveSettings, setLiveSettings] = useState<LiveStudioSettings | null>(null);

  useEffect(() => {
    // Public read-only subscriptions matching firestore.rules (enabled == true / published == true / global settings)
    const unsubServices = onSnapshot(
      query(collection(db, 'services'), where('enabled', '==', true)),
      (snap) => {
        if (snap.empty) {
          setLiveServices(null);
          return;
        }
        const mapped: Service[] = snap.docs
          .map((d) => {
            const r = d.data() as ServiceCMSRecord;
            return {
              id: d.id,
              number: r.number || '01',
              title: r.title,
              titleEn: r.titleEn,
              englishTitle: r.englishTitle,
              description: r.description || '',
              descriptionEn: r.descriptionEn || '',
              shortTag: r.shortTag || 'CREATIVE SERVICE',
              visualType: r.visualType || 'longform',
              features: r.features || [],
              featuresEn: r.featuresEn || [],
              deliverables: r.deliverables || [],
              deliverablesEn: r.deliverablesEn || [],
              featured: Boolean(r.featured),
              accent: r.accent || 'cyan',
            };
          })
          .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
        setLiveServices(mapped);
      },
      () => {
        // Fallback gracefully to bundled static services if offline or rules not yet seeded
        setLiveServices(null);
      }
    );

    const unsubPortfolio = onSnapshot(
      query(collection(db, 'portfolio_items'), where('published', '==', true)),
      (snap) => {
        if (snap.empty) {
          setLivePortfolio(null);
          return;
        }
        const mapped: PortfolioItem[] = snap.docs.map((d) => {
          const r = d.data() as PortfolioCMSRecord;
          return {
            id: d.id,
            title: r.title,
            titleEn: r.titleEn,
            englishTitle: r.englishTitle || r.titleEn,
            description: r.description || '',
            descriptionEn: r.descriptionEn || '',
            category: r.category || 'youtube',
            videoUrl: r.videoUrl || '',
            thumbnailUrl: r.thumbnailUrl || 'placeholder:tokyo-cyber',
            duration: r.duration || '01:00',
            softwareUsed: r.softwareUsed || ['Premiere Pro'],
            client: r.client || 'f.cuts Studio',
            clientEn: r.clientEn || 'f.cuts Studio',
            date: r.date || '2027',
            isDemo: false,
          };
        });
        setLivePortfolio(mapped);
      },
      () => {
        setLivePortfolio(null);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'site_settings', 'global'),
      (snap) => {
        if (!snap.exists()) {
          setLiveSettings(null);
          return;
        }
        const r = snap.data() as SiteSettingsRecord;
        setLiveSettings({
          brandName: r.brandName || defaultLiveSettings.brandName,
          siteTitle: r.siteTitle || defaultLiveSettings.siteTitle,
          siteTitleEn: r.siteTitleEn || defaultLiveSettings.siteTitleEn,
          siteDescription: r.siteDescription || '',
          siteDescriptionEn: r.siteDescriptionEn || '',
          logoUrl: r.logoUrl || defaultLiveSettings.logoUrl,
          email: r.email ?? defaultLiveSettings.email,
          phone: r.phone ?? defaultLiveSettings.phone,
          whatsapp: r.whatsapp ?? defaultLiveSettings.whatsapp,
          instagram: r.instagram ?? defaultLiveSettings.instagram,
          tiktok: r.tiktok ?? defaultLiveSettings.tiktok,
          maintenanceMode: Boolean(r.maintenanceMode),
        });
      },
      () => {
        setLiveSettings(null);
      }
    );

    return () => {
      unsubServices();
      unsubPortfolio();
      unsubSettings();
    };
  }, []);

  // Sync dynamic page title & meta description when live settings change
  useEffect(() => {
    if (!liveSettings) return;
    const title = language === 'ar' ? liveSettings.siteTitle : liveSettings.siteTitleEn;
    if (title) {
      document.title = title;
    }
    const desc = language === 'ar' ? liveSettings.siteDescription : liveSettings.siteDescriptionEn;
    if (desc) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', desc);
    }
  }, [liveSettings, language]);

  const value = useMemo<StudioDataContextValue>(
    () => ({
      services: liveServices && liveServices.length > 0 ? liveServices : defaultServices,
      portfolioItems: livePortfolio && livePortfolio.length > 0 ? livePortfolio : defaultPortfolio,
      siteSettings: liveSettings || defaultLiveSettings,
      isLiveSynced: Boolean(liveServices || livePortfolio || liveSettings),
    }),
    [liveServices, livePortfolio, liveSettings]
  );

  return <StudioDataContext.Provider value={value}>{children}</StudioDataContext.Provider>;
}

export function useStudioData(): StudioDataContextValue {
  return useContext(StudioDataContext);
}
