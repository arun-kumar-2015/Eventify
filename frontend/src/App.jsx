import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedOrgRoute, ProtectedAdminRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import RegisterOrgPage from './pages/RegisterOrgPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import DashboardOverviewPage from './pages/DashboardOverviewPage';
import MyEventsPage from './pages/MyEventsPage';
import CreateEventPage from './pages/CreateEventPage';
import EventManagePage from './pages/EventManagePage';
import OrgParticipantsPage from './pages/OrgParticipantsPage';
import OrgSettingsPage from './pages/OrgSettingsPage';
import PublicEventPage from './pages/PublicEventPage';
import RegistrationConfirmationPage from './pages/RegistrationConfirmationPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminOrganizationsPage from './pages/AdminOrganizationsPage';
import AdminEventsPage from './pages/AdminEventsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<RegisterOrgPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route path="/registration/:registrationId" element={<RegistrationConfirmationPage />} />

            {/* Protected Organization Dashboard Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedOrgRoute>
                  <DashboardOverviewPage />
                </ProtectedOrgRoute>
              }
            />
            <Route
              path="/dashboard/events"
              element={
                <ProtectedOrgRoute>
                  <MyEventsPage />
                </ProtectedOrgRoute>
              }
            />
            <Route
              path="/dashboard/events/create"
              element={
                <ProtectedOrgRoute>
                  <CreateEventPage />
                </ProtectedOrgRoute>
              }
            />
            <Route
              path="/dashboard/events/:id"
              element={
                <ProtectedOrgRoute>
                  <EventManagePage />
                </ProtectedOrgRoute>
              }
            />
            <Route
              path="/dashboard/participants"
              element={
                <ProtectedOrgRoute>
                  <OrgParticipantsPage />
                </ProtectedOrgRoute>
              }
            />
            <Route
              path="/dashboard/settings"
              element={
                <ProtectedOrgRoute>
                  <OrgSettingsPage />
                </ProtectedOrgRoute>
              }
            />

            {/* Protected Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminDashboardPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/organizations"
              element={
                <ProtectedAdminRoute>
                  <AdminOrganizationsPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <ProtectedAdminRoute>
                  <AdminEventsPage />
                </ProtectedAdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
