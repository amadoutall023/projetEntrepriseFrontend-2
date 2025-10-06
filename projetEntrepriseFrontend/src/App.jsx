import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuth from './hooks/useAuth';

// Pages
import Login from './pages/auth/Login';
import Profile from './pages/auth/Profile';
import Companies from './pages/companies/Companies';
import Employees from './pages/employees/Employees';
import Payruns from './pages/payruns/Payruns';
import Payslips from './pages/payslips/Payslips';
import Payments from './pages/payments/Payments';
import Attendance from './pages/attendance/Attendance';
import Dashboard from './pages/dashboard/Dashboard';
import NotFound from './pages/errors/NotFound';
import Forbidden from './pages/errors/Forbidden';

// Components
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Composant de redirection basé sur le rôle
const RoleBasedRedirect = () => {
  const { user } = useAuth();

  // Super Admin sans entreprise : doit créer une entreprise d'abord
  if (user?.role === 'SUPER_ADMINISTRATEUR' && !user?.companyId) {
    return <Navigate to="/companies" replace />;
  }

  // Super Admin avec entreprise : entreprises (son menu principal)
  if (user?.role === 'SUPER_ADMINISTRATEUR') {
    return <Navigate to="/companies" replace />;
  }

  // Admin Entreprise : employés (leur fonction principale)
  if (user?.role === 'ADMINISTRATEUR') {
    return <Navigate to="/employees" replace />;
  }

  // Caissier : paiements (leur fonction principale)
  if (user?.role === 'CAISSIER') {
    return <Navigate to="/payments" replace />;
  }

  // Autres rôles : employés
  return <Navigate to="/employees" replace />;
};

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        {/* Routes publiques */}
        <Route path="/login" element={<Login />} />

        {/* Routes protégées avec layout */}
        <Route path="/" element={<Layout />}>
          {/* Redirection par défaut selon le rôle */}
          <Route index element={
            <ProtectedRoute>
              <RoleBasedRedirect />
            </ProtectedRoute>
          } />

          {/* Routes nécessitant une authentification */}
          <Route path="profile" element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } />

          {/* Routes réservées au Super Admin */}
          <Route path="companies" element={
            <ProtectedRoute requiredRole="SUPER_ADMINISTRATEUR">
              <Companies />
            </ProtectedRoute>
          } />

          {/* Routes pour Admin entreprise et Caissiers (caissiers en lecture seule) - PAS pour Super Admin */}
          <Route path="employees" element={
            <ProtectedRoute allowedRoles={['ADMINISTRATEUR', 'CAISSIER']}>
              <Employees />
            </ProtectedRoute>
          } />

          {/* Route pour les employés d'une entreprise spécifique - pour Super Admin */}
          <Route path="companies/:companyId/employees" element={
            <ProtectedRoute allowedRoles={['SUPER_ADMINISTRATEUR']}>
              <Employees />
            </ProtectedRoute>
          } />
          <Route path="payruns" element={
            <ProtectedRoute allowedRoles={['ADMINISTRATEUR']}>
              <Payruns />
            </ProtectedRoute>
          } />
          <Route path="attendance" element={
            <ProtectedRoute allowedRoles={['ADMINISTRATEUR']}>
              <Attendance />
            </ProtectedRoute>
          } />

          {/* Routes pour Caissiers et Admin entreprise - PAS pour Super Admin */}
          <Route path="payslips" element={
            <ProtectedRoute allowedRoles={['CAISSIER', 'ADMINISTRATEUR']}>
              <Payslips />
            </ProtectedRoute>
          } />
          <Route path="payments" element={
            <ProtectedRoute allowedRoles={['CAISSIER', 'ADMINISTRATEUR']}>
              <Payments />
            </ProtectedRoute>
          } />

          {/* Route pour Admin entreprise uniquement - PAS pour Super Admin */}
          <Route path="dashboard" element={
            <ProtectedRoute allowedRoles={['ADMINISTRATEUR']}>
              <Dashboard />
            </ProtectedRoute>
          } />

          {/* Pages d'erreur */}
          <Route path="403" element={<Forbidden />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Toaster />
    </Router>
  );
}

export default App;