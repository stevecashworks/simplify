import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import { SiteDataProvider } from './context/SiteDataContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { WorkPage } from './pages/WorkPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <SiteDataProvider>
              <Routes>
                <Route path="/admin/*" element={<AdminDashboardPage />} />

                <Route
                  path="/"
                  element={
                    <PublicLayout>
                      <HomePage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/work"
                  element={
                    <PublicLayout>
                      <WorkPage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/work/:slug"
                  element={
                    <PublicLayout>
                      <ProjectDetailPage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/services"
                  element={
                    <PublicLayout>
                      <ServicesPage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <PublicLayout>
                      <AboutPage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <PublicLayout>
                      <ContactPage />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/privacy"
                  element={
                    <PublicLayout>
                      <LegalPage type="privacy" />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/terms"
                  element={
                    <PublicLayout>
                      <LegalPage type="terms" />
                    </PublicLayout>
                  }
                />
                <Route
                  path="*"
                  element={
                    <PublicLayout>
                      <NotFoundPage />
                    </PublicLayout>
                  }
                />
              </Routes>
            </SiteDataProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
