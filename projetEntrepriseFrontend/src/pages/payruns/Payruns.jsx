import { useState, useEffect } from 'react';
import { getPayruns, createPayrun, updatePayrun, deletePayrun, generatePayslips } from '../../api/payruns';
import { formatDate } from '../../utils/formatDate';
import useAuth from '../../hooks/useAuth';
import toast from 'react-hot-toast';

const Payruns = () => {
  const { user } = useAuth();
  const [payruns, setPayruns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPayrun, setSelectedPayrun] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [payrunForm, setPayrunForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
    description: ''
  });

  useEffect(() => {
    loadPayruns();
  }, []);

  const loadPayruns = async () => {
    try {
      const data = await getPayruns();
      setPayruns(data || []);
    } catch (error) {
      console.error('Erreur chargement cycles:', error);
      toast.error('Erreur lors du chargement des cycles de paie');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Début du mois actuel
    const startDate = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0];
    // Fin du mois actuel
    const endDate = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0];

    setPayrunForm({
      name: `Cycle ${now.toLocaleString('fr-FR', { month: 'long', year: 'numeric' })}`,
      startDate,
      endDate,
      description: ''
    });
    setShowCreateModal(true);
  };

  const openEditModal = (payrun) => {
    setSelectedPayrun(payrun);
    setPayrunForm({
      name: payrun.nom || payrun.name || '',
      startDate: payrun.dateDebut ? new Date(payrun.dateDebut).toISOString().split('T')[0] : '',
      endDate: payrun.dateFin ? new Date(payrun.dateFin).toISOString().split('T')[0] : '',
      description: payrun.description || ''
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!payrunForm.name || !payrunForm.startDate || !payrunForm.endDate) {
      toast.error('Le nom, la date de début et la date de fin sont requis');
      return;
    }

    if (!user?.entrepriseId && !user?.companyId) {
      toast.error('Informations d\'entreprise manquantes');
      return;
    }

    setSubmitting(true);
    try {
      const payrunData = {
        name: payrunForm.name,
        startDate: new Date(payrunForm.startDate),
        endDate: new Date(payrunForm.endDate),
        companyId: user.entrepriseId || user.companyId
      };

      if (payrunForm.description) {
        payrunData.description = payrunForm.description;
      }

      if (showCreateModal) {
        await createPayrun(payrunData);
        toast.success('Cycle de paie créé avec succès !');
        setShowCreateModal(false);
      } else if (showEditModal) {
        await updatePayrun(selectedPayrun.id, payrunData);
        toast.success('Cycle de paie modifié avec succès !');
        setShowEditModal(false);
        setSelectedPayrun(null);
      }
      loadPayruns();
    } catch (error) {
      console.error('Erreur sauvegarde cycle:', error);
      if (error.response?.status === 400) {
        toast.error('Données invalides');
      } else if (error.response?.status === 409) {
        toast.error('Un cycle existe déjà pour cette période');
      } else {
        toast.error('Erreur lors de la sauvegarde');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (payrunId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce cycle de paie ?')) {
      return;
    }

    try {
      await deletePayrun(payrunId);
      toast.success('Cycle de paie supprimé avec succès !');
      loadPayruns();
    } catch (error) {
      console.error('Erreur suppression cycle:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleGeneratePayslips = async (payrunId) => {
    if (!window.confirm('Générer les bulletins de paie pour ce cycle ? Cette action créera un bulletin pour chaque employé actif.')) {
      return;
    }

    setGenerating(true);
    try {
      await generatePayslips(payrunId);
      toast.success('Bulletins de paie générés avec succès !');
      loadPayruns(); // Recharger pour voir les changements
    } catch (error) {
      console.error('Erreur génération bulletins:', error);
      toast.error('Erreur lors de la génération des bulletins');
    } finally {
      setGenerating(false);
    }
  };

  const getStatusBadge = (statut) => {
    const statusConfig = {
      BROUILLON: { color: '#6b7280', label: 'Brouillon' },
      ACTIF: { color: '#10b981', label: 'Actif' },
      CLOTURE: { color: '#3b82f6', label: 'Clôturé' },
      ANNULE: { color: '#ef4444', label: 'Annulé' }
    };

    const config = statusConfig[statut] || { color: '#6b7280', label: statut };

    return (
      <span style={{
        background: config.color + '20',
        color: config.color,
        padding: '0.25rem 0.5rem',
        borderRadius: '12px',
        fontSize: '0.875rem',
        fontWeight: '500'
      }}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Cycles de paie</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Chargement des cycles de paie...
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Cycles de paie</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Gérez les cycles de paie et générez les bulletins de salaire
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          ➕ Nouveau cycle
        </button>
      </div>

      {/* Liste des cycles */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Cycles de paie ({payruns.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          {payruns.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
              <h3>Aucun cycle de paie trouvé</h3>
              <p>Créez votre premier cycle de paie pour commencer.</p>
              <p style={{ marginTop: '1rem' }}>
                <button className="btn btn-primary" onClick={openCreateModal}>
                  Créer un cycle
                </button>
              </p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Période</th>
                  <th>Description</th>
                  <th>Statut</th>
                  <th>Date de création</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payruns.map((payrun) => (
                  <tr key={payrun.id}>
                    <td>{payrun.nom || payrun.name || '-'}</td>
                    <td>
                      {payrun.dateDebut && payrun.dateFin ?
                        `${formatDate(payrun.dateDebut)} - ${formatDate(payrun.dateFin)}` :
                        'N/A'
                      }
                    </td>
                    <td>{payrun.description || '-'}</td>
                    <td>{getStatusBadge(payrun.statut)}</td>
                    <td>{formatDate(payrun.creeLe || payrun.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => openEditModal(payrun)}
                          title="Modifier"
                        >
                          ✏️
                        </button>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleGeneratePayslips(payrun.id)}
                            disabled={generating || payrun.statut === 'CLOTURE'}
                            title="Générer bulletins"
                          >
                            📄
                          </button>
                          <button
                            className="btn btn-sm btn-info"
                            onClick={() => window.open(`/payslips?cycle=${payrun.id}`, '_blank')}
                            title="Voir bulletins"
                          >
                            👁️
                          </button>
                        </div>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(payrun.id)}
                          disabled={payrun.statut === 'CLOTURE'}
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de création */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Créer un nouveau cycle de paie</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nom du cycle</label>
                  <input
                    type="text"
                    className="form-input"
                    value={payrunForm.name}
                    onChange={(e) => setPayrunForm({ ...payrunForm, name: e.target.value })}
                    placeholder="Ex: Cycle Septembre 2024"
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date de début</label>
                  <input
                    type="date"
                    className="form-input"
                    value={payrunForm.startDate}
                    onChange={(e) => setPayrunForm({ ...payrunForm, startDate: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date de fin</label>
                  <input
                    type="date"
                    className="form-input"
                    value={payrunForm.endDate}
                    onChange={(e) => setPayrunForm({ ...payrunForm, endDate: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description (optionnel)</label>
                  <textarea
                    className="form-input"
                    value={payrunForm.description}
                    onChange={(e) => setPayrunForm({ ...payrunForm, description: e.target.value })}
                    placeholder="Description du cycle..."
                    rows="3"
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? 'Création...' : 'Créer le cycle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de modification */}
      {showEditModal && selectedPayrun && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Modifier le cycle de paie</h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nom du cycle</label>
                  <input
                    type="text"
                    className="form-input"
                    value={payrunForm.name}
                    onChange={(e) => setPayrunForm({ ...payrunForm, name: e.target.value })}
                    placeholder="Ex: Cycle Septembre 2024"
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date de début</label>
                  <input
                    type="date"
                    className="form-input"
                    value={payrunForm.startDate}
                    onChange={(e) => setPayrunForm({ ...payrunForm, startDate: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Date de fin</label>
                  <input
                    type="date"
                    className="form-input"
                    value={payrunForm.endDate}
                    onChange={(e) => setPayrunForm({ ...payrunForm, endDate: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description (optionnel)</label>
                  <textarea
                    className="form-input"
                    value={payrunForm.description}
                    onChange={(e) => setPayrunForm({ ...payrunForm, description: e.target.value })}
                    placeholder="Description du cycle..."
                    rows="3"
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? 'Modification...' : 'Modifier le cycle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payruns;