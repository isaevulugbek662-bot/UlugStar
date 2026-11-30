import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { enableAppMode } from './lib/appMode';
import StudentPage from './pages/StudentPage';

enableAppMode();

const AdminPage = lazy(() => import('./pages/AdminPage'));
const LearnPage = lazy(() => import('./pages/LearnPage'));

const path = window.location.pathname;
const Page = path.startsWith('/admin') ? AdminPage : path.startsWith('/organish') ? LearnPage : StudentPage;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div className="p-8 text-center text-white/60">Yuklanmoqda…</div>}>
      <Page />
    </Suspense>
  </StrictMode>,
);
