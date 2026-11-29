import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { StudioDataProvider } from './context/StudioDataContext.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  rootEl.removeAttribute('data-boot-pending');
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <LanguageProvider>
          <AuthProvider>
            <StudioDataProvider>
              <App />
            </StudioDataProvider>
          </AuthProvider>
        </LanguageProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
