import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import StudentPage from './pages/StudentPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

const isAdmin = window.location.pathname.startsWith('/admin');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={<div className="p-8 text-center text-stone-500">Yuklanmoqda…</div>}>
        <AdminPage />
      </Suspense>
    ) : (
      <StudentPage />
    )}
  </StrictMode>,
);
