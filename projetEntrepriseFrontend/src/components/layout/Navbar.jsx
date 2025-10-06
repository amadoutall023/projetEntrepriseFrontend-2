import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { User, LogOut, Building } from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, logout, user } = useAuth();

  const displayName = user?.entrepriseNom || user?.companyName || 'Projet Entreprise';
  const displayLogo = user?.entrepriseLogo;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">
          {displayLogo ? (
            <img
              src={displayLogo}
              alt="Logo entreprise"
              style={{ width: '32px', height: '32px', marginRight: '8px', objectFit: 'contain' }}
            />
          ) : (
            <Building size={24} style={{ marginRight: '8px' }} />
          )}
          <span>{displayName}</span>
        </Link>
      </div>
      <div className="navbar-menu">
        {isAuthenticated ? (
          <>
            <div className="navbar-user">
              <span className="navbar-greeting">
                Bonjour, <span className="navbar-username">{user?.name || user?.email}</span>
              </span>
            </div>
            <Link to="/profile" className="navbar-link">
              <User size={16} />
              Profil
            </Link>
            <button onClick={logout} className="navbar-logout">
              <LogOut size={16} />
              Déconnexion
            </button>
          </>
        ) : (
          <Link to="/login" className="navbar-link">
            <span className="navbar-icon">🔐</span>
            Connexion
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;