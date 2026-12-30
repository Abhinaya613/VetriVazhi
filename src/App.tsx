import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { BrandIntroSplash } from './components/BrandIntroSplash';
import { Footer } from './components/Footer';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfileSetupPage } from './pages/ProfileSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { CategoryViewPage } from './pages/CategoryViewPage';
import { SavedPage } from './pages/SavedPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { EntrepreneurshipPage } from './pages/EntrepreneurshipPage';
import { InternationalScholarshipsPage } from './pages/InternationalScholarshipsPage';
import { StudyAbroadPage } from './pages/StudyAbroadPage';
import { ApplicationTrackerPage } from './pages/ApplicationTrackerPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { TamilNaduWelfareSchemesPage } from './pages/TamilNaduWelfareSchemesPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOpportunitiesPage } from './pages/admin/AdminOpportunitiesPage';
import { AdminOpportunityFormPage } from './pages/admin/AdminOpportunityFormPage';
import { AdminSourcesPage } from './pages/admin/AdminSourcesPage';

export default function App() {
  return (
    <Router>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900 selection:bg-emerald-100 selection:text-emerald-900">
              <BrandIntroSplash />
              <Navbar />
              <main className="flex-1">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/opportunities" element={<OpportunitiesPage />} />
                  <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
                  <Route path="/entrepreneurship" element={<EntrepreneurshipPage />} />
                  <Route path="/startups" element={<Navigate to="/entrepreneurship" replace />} />
                  <Route path="/international-scholarships" element={<InternationalScholarshipsPage />} />
                  <Route path="/study-abroad" element={<StudyAbroadPage />} />
                  <Route path="/tn-welfare-schemes" element={<TamilNaduWelfareSchemesPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />

                  {/* Dedicated Category Routes */}
                  <Route
                    path="/scholarships"
                    element={
                      <CategoryViewPage
                        type="Scholarship"
                        title="Scholarships & Higher Education Grants"
                        description="Merit, means-based, minority, and research fellowships from central ministries and state governments."
                      />
                    }
                  />
                  <Route
                    path="/schemes"
                    element={
                      <CategoryViewPage
                        type="Government Scheme"
                        title="Government & Welfare Schemes"
                        description="Direct citizen entitlement schemes, financial incentives, and public welfare programs."
                      />
                    }
                  />
                  <Route
                    path="/exams"
                    element={
                      <CategoryViewPage
                        type="Competitive Exam"
                        title="Competitive Examinations"
                        description="UPSC, SSC, State PSCs, and public recruitment examination notifications and eligibility schedules."
                      />
                    }
                  />
                  <Route
                    path="/jobs"
                    element={
                      <CategoryViewPage
                        type="Government Job"
                        title="Government Recruitment & Vacancies"
                        description="Public sector undertakings, scientific organizations (ISRO, DRDO), and central/state vacancies."
                      />
                    }
                  />

                  {/* Protected Citizen Routes */}
                  <Route
                    path="/profile/setup"
                    element={
                      <ProtectedRoute>
                        <ProfileSetupPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tracker"
                    element={
                      <ProtectedRoute>
                        <ApplicationTrackerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/applications"
                    element={<Navigate to="/tracker" replace />}
                  />
                  <Route
                    path="/saved"
                    element={
                      <ProtectedRoute>
                        <SavedPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/feedback"
                    element={
                      <ProtectedRoute>
                        <FeedbackPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Authentication & Protected Admin Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboardPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/admin/opportunities"
                    element={
                      <AdminRoute>
                        <AdminOpportunitiesPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/admin/opportunities/new"
                    element={
                      <AdminRoute>
                        <AdminOpportunityFormPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/admin/opportunities/:id/edit"
                    element={
                      <AdminRoute>
                        <AdminOpportunityFormPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/admin/sources"
                    element={
                      <AdminRoute>
                        <AdminSourcesPage />
                      </AdminRoute>
                    }
                  />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </Router>
  );
}
