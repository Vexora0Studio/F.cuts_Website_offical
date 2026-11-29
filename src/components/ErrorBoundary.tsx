import React from 'react';
import { translations } from '../translations';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

function getSafeCopy() {
  try {
    const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
    return translations[lang].errorBoundary;
  } catch {
    return translations.ar.errorBoundary;
  }
}

function ErrorFallback({ errorMessage }: { errorMessage?: string }) {
  const copy = getSafeCopy();
  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6 text-center">
      <div className="max-w-md bg-[#0b0c10] border border-white/15 rounded-2xl p-8 space-y-4">
        <p dir="ltr" className="font-display font-extrabold text-2xl text-white">
          f.<span className="text-[#00E5FF]">cuts</span>
        </p>
        <p className="text-sm text-neutral-300 leading-relaxed">{copy.message}</p>
        {errorMessage && (
          <p dir="ltr" className="text-[11px] font-mono text-neutral-500 break-words">
            {errorMessage}
          </p>
        )}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-6 py-3 rounded-xl bg-[#00E5FF] text-[#050505] font-extrabold text-xs tracking-wider uppercase hover:bg-white transition-colors cursor-pointer"
        >
          {copy.reloadBtn}
        </button>
      </div>
    </div>
  );
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare readonly props: ErrorBoundaryProps;
  state: ErrorBoundaryState = { hasError: false, errorMessage: undefined };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('f.cuts render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }
      return <ErrorFallback errorMessage={this.state.errorMessage} />;
    }

    return this.props.children;
  }
}
