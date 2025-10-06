import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const ProtectedRoute = ({ children, requiredRole = null, allowedRoles = null }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Si l'utilisateur n'est pas authentifié, rediriger vers login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Si un rôle spécifique est requis (pour compatibilité)
  if (requiredRole && user?.role !== requiredRole) {
    // Si l'utilisateur n'a pas le bon rôle, rediriger vers une page appropriée
    if (user?.role === 'SUPER_ADMINISTRATEUR') {
      return <Navigate to="/companies" replace />;
    } else {
      return <Navigate to="/employees" replace />;
    }
  }

  // Si des rôles autorisés sont spécifiés
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Si l'utilisateur n'a pas un rôle autorisé, rediriger vers une page appropriée
    if (user?.role === 'SUPER_ADMINISTRATEUR') {
      return <Navigate to="/companies" replace />;
    } else if (user?.role === 'ADMINISTRATEUR') {
      return <Navigate to="/employees" replace />;
    } else if (user?.role === 'CAISSIER') {
      return <Navigate to="/payments" replace />;
    } else {
      return <Navigate to="/employees" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;