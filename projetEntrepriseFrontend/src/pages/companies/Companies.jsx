import { useState, useEffect } from 'react';
import { getCompanies, createCompany, deleteCompany, uploadCompanyLogo } from '../../api/companies';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { Eye, Edit, Trash2, Users } from 'lucide-react';

const Companies = () => {
  const { user } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    currency: 'XOF',
    payPeriodType: 'MENSUEL',
    adminEmail: '',
    adminPassword: '',
    logo: null
  });

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    try {
      // Essayer de charger toutes les entreprises (nécessite SUPER_ADMIN)
      const data = await getCompanies();
      setCompanies(Array.isArray(data) ? data : data?.companies || data?.data || []);
    } catch (error) {
      // Si accès refusé, afficher un message ou rediriger
      console.error('Erreur lors du chargement des entreprises:', error);
      if (error.response?.status === 403) {
        // L'utilisateur n'est pas SUPER_ADMIN, afficher message d'accès refusé
        setCompanies([]);
        toast.error('Accès refusé - seuls les super administrateurs peuvent voir toutes les entreprises');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    // Validation côté client
    if (!formData.name.trim()) {
      toast.error('Le nom de l\'entreprise est requis');
      return;
    }

    // Validation des valeurs autorisées pour payPeriodType
    const validPayPeriodTypes = ['MENSUEL', 'HEBDOMADAIRE', 'QUOTIDIEN'];
    if (!formData.payPeriodType || !validPayPeriodTypes.includes(formData.payPeriodType)) {
      toast.error('Le type de période de paie doit être Mensuel, Hebdomadaire ou Quotidien');
      return;
    }

    // Validation des valeurs autorisées pour currency (optionnel mais si fourni, doit être valide)
    const validCurrencies = ['XOF', 'EUR', 'USD'];
    if (formData.currency && !validCurrencies.includes(formData.currency)) {
      toast.error('La devise doit être XOF, EUR ou USD');
      return;
    }

    // Validation du logo
    if (formData.logo) {
      const maxSize = 2 * 1024 * 1024; // 2MB
      if (formData.logo.size > maxSize) {
        toast.error('Le logo ne doit pas dépasser 2MB');
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(formData.logo.type)) {
        toast.error('Le logo doit être au format JPG, PNG ou GIF');
        return;
      }
    }

    // Validation des champs Admin (uniquement pour Super Admin)
    if (user?.role === 'SUPER_ADMINISTRATEUR') {
      if (!formData.adminEmail.trim()) {
        toast.error('L\'email de l\'administrateur est requis');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.adminEmail)) {
        toast.error('Format d\'email invalide pour l\'administrateur');
        return;
      }
      if (!formData.adminPassword.trim()) {
        toast.error('Le mot de passe de l\'administrateur est requis');
        return;
      }
      if (formData.adminPassword.length < 6) {
        toast.error('Le mot de passe doit contenir au moins 6 caractères');
        return;
      }
    }

    setSubmitting(true);
    try {
      // Créer l'entreprise sans le logo
      const companyData = { ...formData };
      delete companyData.logo;

      const newCompany = await createCompany(companyData);

      // Si un logo est fourni, l'uploader séparément
      if (formData.logo) {
        await uploadCompanyLogo(newCompany.id || newCompany.company?.id, formData.logo);
      }

      toast.success('Entreprise créée avec succès');
      setFormData({
        name: '',
        address: '',
        currency: 'XOF',
        payPeriodType: 'MENSUEL',
        adminEmail: '',
        adminPassword: '',
        logo: null
      });
      setShowForm(false);
      loadCompanies();
    } catch (error) {
      console.error('Erreur lors de la création:', error);
      if (error.response?.status === 403) {
        toast.error('Accès refusé - vous n\'avez pas les permissions pour créer une entreprise');
      } else if (error.response?.status === 400) {
        toast.error('Données invalides - vérifiez les informations saisies');
      } else if (error.response?.status === 409) {
        toast.error('Une entreprise avec ce nom existe déjà');
      } else {
        toast.error('Erreur lors de la création de l\'entreprise');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette entreprise ?')) {
      try {
        await deleteCompany(id);
        toast.success('Entreprise supprimée avec succès');
        loadCompanies();
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        if (error.response?.status === 403) {
          toast.error('Accès refusé - vous n\'avez pas les permissions pour supprimer cette entreprise');
        } else if (error.response?.status === 404) {
          toast.error('Entreprise introuvable');
        } else {
          toast.error('Erreur lors de la suppression de l\'entreprise');
        }
      }
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Entreprises</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Gestion des entreprises clientes
          </p>
        </div>
        {user?.role === 'SUPER_ADMINISTRATEUR' && (
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Annuler' : '+ Nouvelle entreprise'}
          </button>
        )}

        {user?.role === 'CAISSIER' && (
          <div className="alert alert-info" style={{ padding: '1rem', background: '#e3f2fd', border: '1px solid #2196f3', borderRadius: '8px', color: '#0d47a1' }}>
            <strong>Mode consultation:</strong> Vous pouvez consulter la liste des entreprises mais pas les modifier.
          </div>
        )}
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">Ajouter une entreprise</h3>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Nom de l'entreprise</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Adresse</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Devise</label>
                <select
                  className="form-input"
                  value={formData.currency}
                  onChange={(e) => setFormData({...formData, currency: e.target.value})}
                  required
                >
                  <option value="XOF">Franc CFA (XOF)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="USD">Dollar US (USD)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Période de paie</label>
                <select
                  className="form-input"
                  value={formData.payPeriodType}
                  onChange={(e) => setFormData({...formData, payPeriodType: e.target.value})}
                  required
                >
                  <option value="MENSUEL">Mensuel</option>
                  <option value="HEBDOMADAIRE">Hebdomadaire</option>
                  <option value="QUOTIDIEN">Quotidien</option>
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Logo de l'entreprise (optionnel)</label>
                <input
                  type="file"
                  className="form-input"
                  accept="image/*"
                  onChange={(e) => setFormData({...formData, logo: e.target.files[0]})}
                />
                <small style={{ color: 'var(--text-secondary)' }}>
                  Formats acceptés: JPG, PNG, GIF. Taille maximale: 2MB
                </small>
              </div>
            </div>

            {/* Champs Admin - Uniquement pour Super Admin */}
            {user?.role === 'SUPER_ADMINISTRATEUR' && (
              <>
                <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <h4 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Informations de l'Administrateur</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Email de l'administrateur</label>
                      <input
                        type="email"
                        className="form-input"
                        value={formData.adminEmail}
                        onChange={(e) => setFormData({...formData, adminEmail: e.target.value})}
                        placeholder="admin@entreprise.com"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mot de passe de l'administrateur</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.adminPassword}
                        onChange={(e) => setFormData({...formData, adminPassword: e.target.value})}
                        placeholder="Mot de passe sécurisé"
                        required
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button type="submit" className="btn btn-success" disabled={submitting}>
                {submitting ? 'Création...' : 'Créer'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowForm(false)}
                disabled={submitting}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Liste des entreprises ({Array.isArray(companies) ? companies.length : 0})</h3>
        </div>
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Chargement...
          </div>
        ) : companies.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Aucune entreprise trouvée
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
            {Array.isArray(companies) && companies.map((company) => (
              <div key={company.id} className="card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                  {company.logo ? (
                    <img
                      src={company.logo}
                      alt={`Logo ${company.nom || company.name}`}
                      style={{ width: '50px', height: '50px', objectFit: 'contain', borderRadius: '8px', marginRight: '1rem' }}
                    />
                  ) : (
                    <div style={{
                      width: '50px',
                      height: '50px',
                      background: 'var(--background-secondary)',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-secondary)',
                      fontSize: '1.5rem',
                      marginRight: '1rem'
                    }}>
                      🏢
                    </div>
                  )}
                  <div>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem' }}>{company.nom || company.name}</h3>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {company.adresse || company.address || 'Adresse non spécifiée'}
                    </p>
                  </div>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Devise:</span>
                    <span>{company.devise || company.currency || '-'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Période:</span>
                    <span>{company.typePeriodePaie || company.payPeriodType || '-'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Créée:</span>
                    <span>{formatDate(company.creeLe || company.createdAt)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  {user?.role === 'SUPER_ADMINISTRATEUR' ? (
                    <>
                      <button
                        className="btn btn-info btn-sm"
                        onClick={() => window.location.href = `/companies/${company.id}/employees`}
                        title="Accéder à la gestion de cette entreprise"
                      >
                        <Eye size={16} />
                      </button>
                      <button className="btn btn-secondary btn-sm" title="Modifier">
                        <Edit size={16} />
                      </button>
                      <button
                        className="btn btn-error btn-sm"
                        onClick={() => handleDelete(company.id)}
                        title="Supprimer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => window.location.href = `/companies/${company.id}/employees`}
                      title="Employés"
                    >
                      <Users size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Companies;