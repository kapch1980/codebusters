import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProgressProvider } from './lib/ProgressContext';
import { AboutPage } from './pages/AboutPage';
import { CipherPage } from './pages/CipherPage';
import { DrillPage } from './pages/DrillPage';
import { Home } from './pages/Home';
import { MockPage } from './pages/MockPage';
import { PrintPage } from './pages/PrintPage';
import { QuizPage } from './pages/QuizPage';
import { ProgressPage } from './pages/ProgressPage';
import { ReferencePage } from './pages/ReferencePage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="learn/:cipher" element={<CipherPage />} />
            <Route path="drill" element={<DrillPage />} />
            <Route path="quiz" element={<QuizPage />} />
            <Route path="mock" element={<MockPage />} />
            <Route path="print" element={<PrintPage />} />
            <Route path="reference" element={<ReferencePage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="admin" element={<Suspense fallback={<p className="page muted">Loading dashboard…</p>}><AdminPage /></Suspense>} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}
