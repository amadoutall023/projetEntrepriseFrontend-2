import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { Building, BarChart3, Users, Calendar, Clock, FileText, CreditCard } from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        {user?.entrepriseLogo ? (
          <img
            src={user.entrepriseLogo}
            alt="Logo entreprise"
            style={{ width: '40px', height: '40px', marginRight: '10px', borderRadius: '4px' }}
          />
        ) : (
          <Building size={32} style={{ marginRight: '10px' }} />
        )}
        <div>
          <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>
            {user?.entrepriseNom || user?.companyName || 'Projet Entreprise'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Entreprise</div>
        </div>
      </div>
      <ul>
        {user?.role === 'ADMINISTRATEUR' && (
          <li><Link to="/dashboard">
            <BarChart3 size={16} />
            Dashboard
          </Link></li>
        )}

        {/* Gestion des employés - pour Admin entreprise et Caissiers (lecture seule) - PAS pour Super Admin */}
        {(user?.role === 'ADMINISTRATEUR' || user?.role === 'CAISSIER') && (
          <li><Link to="/employees">
            <Users size={16} />
            Employés
          </Link></li>
        )}

        {/* Cycles de paie - pour Admin entreprise uniquement - PAS pour Super Admin */}
        {user?.role === 'ADMINISTRATEUR' && (
          <li><Link to="/payruns">
            <Calendar size={16} />
            Cycles de paie
          </Link></li>
        )}

        {/* Pointage - pour Admin entreprise uniquement */}
        {user?.role === 'ADMINISTRATEUR' && (
          <li><Link to="/attendance">
            <Clock size={16} />
            Pointage
          </Link></li>
        )}

        {/* Entreprises - pour Super Admin uniquement */}
        {user?.role === 'SUPER_ADMINISTRATEUR' && (
          <li><Link to="/companies">
            <Building size={16} />
            Entreprises
          </Link></li>
        )}

        {/* Bulletins de paie - pour Admin entreprise et Caissiers - PAS pour Super Admin */}
        {(user?.role === 'ADMINISTRATEUR' || user?.role === 'CAISSIER') && (
          <li><Link to="/payslips">
            <FileText size={16} />
            Bulletins de paie
          </Link></li>
        )}

        {/* Paiements - pour Caissiers et Admin entreprise - PAS pour Super Admin */}
        {(user?.role === 'CAISSIER' || user?.role === 'ADMINISTRATEUR') && (
          <li><Link to="/payments">
            <CreditCard size={16} />
            Paiements
          </Link></li>
        )}
      </ul>
    </aside>
  );
};

export default Sidebar;