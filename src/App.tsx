import React, { useState, useEffect, Suspense, lazy } from 'react';
import LoadingScreen from './components/LoadingScreen';
import Scene3DCanvas from './components/Scene3DCanvas';
import CustomCursor from './components/CustomCursor';
import ScrollProgressBar from './components/ScrollProgressBar';
import Header from './components/Header';
import Hero from './components/Hero';
import Services from './components/Services';
import Portfolio from './components/Portfolio';
import About from './components/About';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import { useLanguage } from './context/LanguageContext';
import { useStudioData } from './context/StudioDataContext';
import { useAuth } from './context/AuthContext';
import { AdminSection } from './types/admin';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const VALID_ADMIN_SECTIONS: AdminSection[] = [
  'overview',
  'analytics',
  'crm',
  'projects',
  'orders',
  'portfolio',
  'services',
  'ai',
  'team',
  'comms',
  'security',
  'backups',
  'settings',
];

function parseAdminHash(): { isAdminRoute: boolean; section: AdminSection } {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#/admin')) {
    return { isAdminRoute: false, section: 'overview' };
  }
  const part = hash.replace(/^#\/admin\/?/, '').split(/[?#]/)[0] as AdminSection;
  return {
    isAdminRoute: true,
    section: VALID_ADMIN_SECTIONS.includes(part) ? part : 'overview',
  };
}

export default function App() {
  const { language, dir } = useLanguage();
  const { siteSettings } = useStudioData();
  const { isAdmin } = useAuth();
  const [activeSection, setActiveSection] = useState('hero');
  const [route, setRoute] = useState(parseAdminHash);

  useEffect(() => {
    const onHashChange = () => setRoute(parseAdminHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route.isAdminRoute) return;
    const sections = ['hero', 'services', 'portfolio', 'about'];

    const handleScroll = () => {
      const scrollPos = window.scrollY + 240;
      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [route.isAdminRoute]);

  const handleNavigate = (sectionId: string) => {
    const targetElement = document.getElementById(sectionId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth' });
      if (sectionId !== 'footer') {
        setActiveSection(sectionId);
      }
    }
  };

  const handleContactNavigate = () => {
    handleNavigate('footer');
  };

  if (route.isAdminRoute) {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center">
              <div className="w-9 h-9 rounded-full border-2 border-[#00E5FF] border-t-transparent animate-spin" />
            </div>
          }
        >
          <AdminApp
            initialSection={route.section}
            onNavigateSection={(sec) => {
              const targetHash = sec === 'overview' ? '#/admin' : `#/admin/${sec}`;
              if (window.location.hash !== targetHash) {
                window.location.hash = targetHash;
              }
            }}
            onExitAdmin={() => {
              window.location.hash = '';
              setRoute({ isAdminRoute: false, section: 'overview' });
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (siteSettings.maintenanceMode && !isAdmin) {
    return (
      <div
        dir={dir}
        className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6 text-center"
      >
        <div className="max-w-md rounded-2xl border border-white/15 bg-[#0b0c10] p-8 space-y-4">
          <img
            src={siteSettings.logoUrl}
            alt={siteSettings.brandName}
            className="w-12 h-12 mx-auto rounded-xl border border-white/15 object-contain p-1"
          />
          <h1 dir="ltr" className="font-display font-extrabold text-2xl">
            f.<span className="text-[#00E5FF]">cuts</span>
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed">
            {language === 'ar'
              ? 'الموقع في وضع الصيانة المجدولة حالياً لتحسين التجربة. سنعود للعمل قريباً.'
              : 'The studio website is currently undergoing scheduled maintenance. We will be back shortly.'}
          </p>
          <a
            href="#/admin"
            className="inline-block px-5 py-2.5 rounded-xl border border-white/15 text-xs font-bold text-[#00E5FF] hover:border-[#00E5FF]"
          >
            Admin Portal
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      id="app-root-container"
      dir={dir}
      className="min-h-screen bg-[#050505] text-white overflow-x-hidden selection:bg-[#00E5FF] selection:text-[#050505] relative"
    >
      {/* Non-blocking Cinematic Studio Preloader */}
      <LoadingScreen />

      {/* Top Scroll Progress Indicator */}
      <ScrollProgressBar />

      {/* Custom Desktop Animated Cursor */}
      <CustomCursor />

      {/* Scroll-Driven Three.js 3D Studio Experience */}
      <ErrorBoundary fallback={null}>
        <Scene3DCanvas />
      </ErrorBoundary>

      {/* Minimal Floating Top Navigation */}
      <Header activeSection={activeSection} onNavigate={handleNavigate} />

      {/* Main Content Layers */}
      <main className="relative z-10">
        <Hero
          onStartProject={handleContactNavigate}
          onExploreWork={() => handleNavigate('portfolio')}
        />

        <Services
          onSelectOption={handleContactNavigate}
          onContact={handleContactNavigate}
        />

        <Portfolio
          onOrderSimilar={handleContactNavigate}
          onContact={handleContactNavigate}
        />

        <About onContact={handleContactNavigate} />
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
