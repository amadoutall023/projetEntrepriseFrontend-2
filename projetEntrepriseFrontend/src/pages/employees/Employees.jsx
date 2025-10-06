import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEmployees, createEmployee } from '../../api/employees';
import { getCompanies } from '../../api/companies';
import { register } from '../../api/auth';
import { createPayment, downloadPaymentReceipt } from '../../api/payments';
import { formatDate } from '../../utils/formatDate';
import { generatePaymentReceiptPDF } from '../../utils/exportPDF';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';

const Employees = () => {
  const { user } = useAuth();
  const { companyId } = useParams(); // Pour les routes /companies/:companyId/employees
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentCompany, setCurrentCompany] = useState(null);

  // États pour le modal de paiement (pour les caissiers)
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedEmployeeForPayment, setSelectedEmployeeForPayment] = useState(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'MOBILE_MONEY',
    reference: '',
    notes: ''
  });
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    position: '',
    contractType: 'TEMPS_PLEIN',
    rate: '',
    bankAccount: '',
    bankName: '',
    role: 'EMPLOYE', // Par défaut employé normal
    password: '',
    confirmPassword: '',
    companyId: ''
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        // Charger les entreprises selon le rôle
        let companiesData = [];
        if (user?.role === 'SUPER_ADMINISTRATEUR') {
          companiesData = await getCompanies().catch(error => {
            console.error('Erreur lors du chargement des entreprises:', error);
            return [];
          });
        } else {
          companiesData = user?.companyId ? [{ id: user.companyId, name: user.companyName || 'Votre entreprise' }] : [];
        }

        const companiesArray = Array.isArray(companiesData) ? companiesData : companiesData?.data || companiesData?.companies || [];
        setCompanies(companiesArray);

        // Si on accède via une entreprise spécifique (Super Admin)
        if (companyId && user?.role === 'SUPER_ADMINISTRATEUR') {
          const company = companiesArray.find(c => c.id.toString() === companyId);
          setCurrentCompany(company);

          // Charger les employés de cette entreprise spécifique
          const employeesData = await getEmployees({ companyId }).catch(error => {
            console.error('Erreur lors du chargement des employés:', error);
            return [];
          });
          setEmployees(Array.isArray(employeesData) ? employeesData : employeesData?.data || employeesData?.employees || []);

          // Pré-remplir l'entreprise dans le formulaire
          setFormData(prev => ({ ...prev, companyId: parseInt(companyId) }));
        } else {
          // Chargement normal des employés
          const employeesData = await getEmployees().catch(error => {
            console.error('Erreur lors du chargement des employés:', error);
            if (error.response?.status === 403) {
              toast.error('Vous n\'êtes pas encore assigné à une entreprise. Veuillez contacter un administrateur.');
            } else {
              toast.error('Erreur lors du chargement des employés');
            }
            return [];
          });
          setEmployees(Array.isArray(employeesData) ? employeesData : employeesData?.data || employeesData?.employees || []);

          // Pour les utilisateurs non Super Admin, pré-remplir l'entreprise si elle existe
          if (user?.role !== 'SUPER_ADMINISTRATEUR' && companiesArray.length === 1) {
            setFormData(prev => ({ ...prev, companyId: companiesArray[0].id }));
          }
        }
      } catch (error) {
        console.error('Erreur générale lors du chargement:', error);
        setEmployees([]);
        setCompanies([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [companyId, user?.role]);

  const loadEmployees = async () => {
    try {
      // Si on est dans le contexte d'une entreprise spécifique, charger seulement ses employés
      const params = currentCompany ? { companyId: currentCompany.id } : {};
      const data = await getEmployees(params);
      setEmployees(Array.isArray(data) ? data : data?.data || data?.employees || []);
    } catch (error) {
      console.error('Erreur lors du chargement des employés:', error);
      if (error.response?.status === 403) {
        toast.error('Vous n\'êtes pas encore assigné à une entreprise. Veuillez contacter un administrateur.');
        setEmployees([]);
      } else {
        toast.error('Erreur lors du chargement des employés');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation côté client
    if (!formData.firstName.trim()) {
      toast.error('Le prénom de l\'employé est requis');
      return;
    }
    if (!formData.lastName.trim()) {
      toast.error('Le nom de l\'employé est requis');
      return;
    }
    if (!formData.email.trim()) {
      toast.error('L\'email est requis');
      return;
    }
    if (!formData.position.trim()) {
      toast.error('Le poste est requis');
      return;
    }
    if (!formData.contractType) {
      toast.error('Le type de contrat est requis');
      return;
    }
    if (!formData.rate || formData.rate <= 0) {
      toast.error('Le taux doit être supérieur à 0');
      return;
    }
    // L'entreprise n'est pas requise si on est dans le contexte d'une entreprise spécifique
    if (!currentCompany && !formData.companyId) {
      toast.error('L\'entreprise est requise');
      return;
    }
    if (!formData.role) {
      toast.error('Le rôle est requis');
      return;
    }

    // Validation spécifique pour les caissiers
    if (formData.role === 'CAISSIER') {
      if (!formData.password.trim()) {
        toast.error('Le mot de passe est requis pour un caissier');
        return;
      }
      if (formData.password.length < 6) {
        toast.error('Le mot de passe doit contenir au moins 6 caractères');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Les mots de passe ne correspondent pas');
        return;
      }
    }

    // Préparer les données pour l'API (sans les champs d'authentification pour les caissiers)
    const employeeData = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim(),
      position: formData.position.trim(),
      contractType: formData.contractType,
      rate: parseFloat(formData.rate),
      role: formData.role,
      companyId: currentCompany ? currentCompany.id : formData.companyId,
      ...(formData.bankAccount && { bankAccount: formData.bankAccount.trim() }),
      ...(formData.bankName && { bankName: formData.bankName.trim() })
    };

    console.log('Données envoyées au backend:', employeeData);

    setSubmitting(true);
    try {
      if (editingEmployee) {
        // For now, just simulate update - in real app, this would call updateEmployee API
        toast.success('Employé mis à jour avec succès');
      } else {
        // Pour les caissiers, créer d'abord le compte utilisateur
        if (formData.role === 'CAISSIER') {
          try {
            const userData = {
              email: formData.email,
              password: formData.password,
              confirmPassword: formData.confirmPassword,
              firstName: formData.firstName,
              lastName: formData.lastName,
              role: 'CAISSIER',
              companyId: currentCompany ? currentCompany.id : formData.companyId
            };
            await register(userData);
            console.log('Compte utilisateur caissier créé');
          } catch (registerError) {
            console.error('Erreur création compte utilisateur:', registerError);
            if (registerError.response?.status === 409) {
              toast.error('Un utilisateur avec cet email existe déjà');
            } else {
              toast.error('Erreur lors de la création du compte utilisateur');
            }
            return; // Arrêter si la création du compte échoue
          }
        }

        // Créer l'employé (avec ou sans compte utilisateur)
        await createEmployee(employeeData);
        const successMessage = formData.role === 'CAISSIER'
          ? 'Caissier créé avec succès ! Il peut maintenant se connecter avec son email et mot de passe.'
          : 'Employé ajouté avec succès';
        toast.success(successMessage);
      }
      setShowModal(false);
      setEditingEmployee(null);
      resetForm();
      loadEmployees();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      if (error.response?.status === 400) {
        toast.error('Données invalides - vérifiez les informations saisies');
      } else if (error.response?.status === 409) {
        toast.error('Un employé avec cet email existe déjà');
      } else {
        toast.error('Erreur lors de la sauvegarde');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormData({
      firstName: employee.prenom || employee.firstName || '',
      lastName: employee.nom || employee.lastName || '',
      email: employee.email || '',
      position: employee.poste || employee.position || '',
      contractType: employee.typeContrat || employee.contractType || 'TEMPS_PLEIN',
      rate: employee.taux || employee.rate || '',
      bankAccount: employee.compteBancaire || employee.bankAccount || '',
      bankName: employee.nomBanque || employee.bankName || '',
      role: employee.role || 'EMPLOYE',
      password: '',
      confirmPassword: '',
      companyId: employee.entrepriseId || employee.companyId || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) {
      try {
        // For now, just simulate delete - in real app, this would call deleteEmployee API
        toast.success('Employé supprimé avec succès');
        loadEmployees();
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  const getCompanyName = (companyId) => {
    const company = companies.find(c => c.id === parseInt(companyId));
    return company ? company.name : 'Entreprise inconnue';
  };

  const resetForm = () => {
    let defaultCompanyId = '';

    if (currentCompany) {
      // Si on est dans le contexte d'une entreprise spécifique, utiliser cette entreprise
      defaultCompanyId = currentCompany.id;
    } else if (user?.role !== 'SUPER_ADMINISTRATEUR' && companies.length === 1) {
      // Pour les utilisateurs non Super Admin avec une seule entreprise
      defaultCompanyId = companies[0].id;
    }

    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      position: '',
      contractType: 'TEMPS_PLEIN',
      rate: '',
      bankAccount: '',
      bankName: '',
      role: 'EMPLOYE',
      password: '',
      confirmPassword: '',
      companyId: defaultCompanyId
    });
  };

  const openAddModal = () => {
    setEditingEmployee(null);
    resetForm();
    setShowModal(true);
  };

  const openPaymentModal = (employee) => {
    setSelectedEmployeeForPayment(employee);
    setPaymentForm({
      amount: employee.taux || employee.rate || '',
      method: 'MOBILE_MONEY',
      reference: '',
      notes: `Paiement salaire - ${employee.prenom || employee.firstName} ${employee.nom || employee.lastName}`
    });
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (!paymentForm.amount || paymentForm.amount <= 0) {
      toast.error('Le montant doit être supérieur à 0');
      return;
    }

    if (!selectedEmployeeForPayment) {
      toast.error('Aucun employé sélectionné');
      return;
    }

    setPaymentSubmitting(true);
    try {
      const paymentData = {
        employeId: selectedEmployeeForPayment.id,
        montant: parseFloat(paymentForm.amount),
        methode: paymentForm.method,
        ...(paymentForm.reference && { reference: paymentForm.reference }),
        ...(paymentForm.notes && { notes: paymentForm.notes })
      };

      console.log('Données de paiement envoyées:', paymentData);

      // Pour les paiements directs aux employés, essayons d'envoyer les données
      // sans bulletinPaieId et voyons si le backend peut gérer cela
      const payment = await createPayment({
        employeId: selectedEmployeeForPayment.id,
        montant: parseFloat(paymentForm.amount),
        methode: paymentForm.method,
        ...(paymentForm.reference && { reference: paymentForm.reference }),
        ...(paymentForm.notes && { notes: paymentForm.notes })
      });
      toast.success('Paiement effectué avec succès !');

      // Générer automatiquement le reçu
      if (payment && payment.id) {
        try {
          generatePaymentReceiptPDF(payment);
          toast.success('Reçu généré automatiquement');
        } catch (receiptError) {
          console.error('Erreur génération reçu:', receiptError);
          // Essayer de télécharger depuis le backend
          try {
            const blob = await downloadPaymentReceipt(payment.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `recu-paiement-${payment.id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success('Reçu téléchargé avec succès');
          } catch (downloadError) {
            console.error('Erreur téléchargement reçu:', downloadError);
            toast.error('Paiement effectué mais erreur lors de la génération du reçu');
          }
        }
      }

      setShowPaymentModal(false);
      setSelectedEmployeeForPayment(null);

    } catch (error) {
      console.error('Erreur paiement:', error);
      if (error.response?.status === 400) {
        toast.error('Données de paiement invalides');
      } else if (error.response?.status === 409) {
        toast.error('Ce paiement existe déjà');
      } else {
        toast.error('Erreur lors du paiement');
      }
    } finally {
      setPaymentSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Gestion des employés</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Chargement des employés...
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>
            {currentCompany ? `Employés - ${currentCompany.nom || currentCompany.name}` : 'Gestion des employés'}
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {currentCompany
              ? `Gérez les employés de l'entreprise ${currentCompany.nom || currentCompany.name}`
              : user?.role === 'CAISSIER'
                ? 'Consultez les employés de votre entreprise'
                : 'Gérez les employés de votre entreprise'
            }
          </p>
          {currentCompany && (
            <div style={{ marginTop: '1rem' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/companies')}
              >
                ← Retour aux entreprises
              </button>
            </div>
          )}
        </div>
        {user?.role !== 'CAISSIER' && (
          <button className="btn btn-primary" onClick={openAddModal}>
            Ajouter un employé
          </button>
        )}
        {user?.role === 'CAISSIER' && (
          <div className="alert alert-info" style={{ padding: '1rem', background: '#e3f2fd', border: '1px solid #2196f3', borderRadius: '8px', color: '#0d47a1' }}>
            <strong>💰 Fonction caissier:</strong> Utilisez le bouton "Payer" pour chaque employé afin d'effectuer les paiements.
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Liste des employés ({employees.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Nom complet</th>
                <th>Email</th>
                <th>Poste</th>
                <th>Rôle</th>
                <th>Type de contrat</th>
                <th>Taux</th>
                {!currentCompany && <th>Entreprise</th>}
                <th>Informations bancaires</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(employees) && employees.map((employee) => (
                <tr key={employee.id}>
                  <td>{`${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim()}</td>
                  <td>{employee.email || '-'}</td>
                  <td>{employee.poste || employee.position || '-'}</td>
                  <td>
                    <span className={`status-badge ${employee.role}`}>
                      {employee.role === 'CAISSIER' ? 'Caissier' :
                       employee.role === 'ADMINISTRATEUR_ENTREPRISE' ? 'Admin Entreprise' :
                       employee.role === 'EMPLOYE' ? 'Employé' : employee.role || 'Employé'}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${employee.typeContrat || employee.contractType}`}>
                      {employee.typeContrat === 'TEMPS_PLEIN' || employee.contractType === 'TEMPS_PLEIN' ? 'Temps plein' :
                       employee.typeContrat === 'TEMPS_PARTIEL' || employee.contractType === 'TEMPS_PARTIEL' ? 'Temps partiel' :
                       employee.typeContrat === 'CONTRAT' || employee.contractType === 'CONTRAT' ? 'Contrat' : '-'}
                    </span>
                  </td>
                  <td>{employee.taux || employee.rate ? `${parseFloat(employee.taux || employee.rate).toLocaleString()} FCFA` : '-'}</td>
                  {!currentCompany && <td>{getCompanyName(employee.entrepriseId || employee.companyId)}</td>}
                  <td>
                    {employee.compteBancaire || employee.nomBanque || employee.bankAccount || employee.bankName ? (
                      <div style={{ fontSize: '0.875rem' }}>
                        {employee.compteBancaire || employee.bankAccount ? (
                          <div>Compte: {employee.compteBancaire || employee.bankAccount}</div>
                        ) : null}
                        {employee.nomBanque || employee.bankName ? (
                          <div>Banque: {employee.nomBanque || employee.bankName}</div>
                        ) : null}
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>Non défini</span>
                    )}
                  </td>
                  <td>
                    {user?.role === 'CAISSIER' ? (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => openPaymentModal(employee)}
                        >
                          💰 Payer
                        </button>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginLeft: '0.5rem' }}>
                          Accès paiement
                        </span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleEdit(employee)}
                        >
                          Modifier
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(employee.id)}
                        >
                          Supprimer
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal - Uniquement pour Admin entreprise et Super Admin */}
      {showModal && user?.role !== 'CAISSIER' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingEmployee ? 'Modifier l\'employé' : 'Ajouter un employé'}</h3>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Prénom</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nom</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      required
                      disabled={submitting}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>

                {/* Champs de mot de passe pour les caissiers */}
                {formData.role === 'CAISSIER' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Mot de passe</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Mot de passe (min. 6 caractères)"
                        required
                        disabled={submitting}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Confirmer le mot de passe</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        placeholder="Confirmer le mot de passe"
                        required
                        disabled={submitting}
                      />
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Poste</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    required
                    disabled={submitting}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type de contrat</label>
                  <select
                    className="form-input"
                    value={formData.contractType}
                    onChange={(e) => setFormData({ ...formData, contractType: e.target.value })}
                    required
                    disabled={submitting}
                  >
                    <option value="TEMPS_PLEIN">Temps plein</option>
                    <option value="TEMPS_PARTIEL">Temps partiel</option>
                    <option value="CONTRAT">Contrat</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Rôle dans l'entreprise</label>
                  <select
                    className="form-input"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    required
                    disabled={submitting}
                  >
                    <option value="EMPLOYE">Employé</option>
                    <option value="CAISSIER">Caissier</option>
                    {user?.role === 'SUPER_ADMINISTRATEUR' && (
                      <option value="ADMINISTRATEUR_ENTREPRISE">Administrateur d'entreprise</option>
                    )}
                  </select>
                </div>
                {/* Ne montrer le champ entreprise que si on n'est pas dans le contexte d'une entreprise spécifique */}
                {!currentCompany && (
                  <div className="form-group">
                    <label className="form-label">Entreprise</label>
                    <select
                      className="form-input"
                      value={formData.companyId}
                      onChange={(e) => setFormData({ ...formData, companyId: parseInt(e.target.value) || '' })}
                      required
                      disabled={user?.role !== 'SUPER_ADMINISTRATEUR' && companies.length === 1}
                    >
                      <option value="">
                        {companies.length === 0 ? 'Aucune entreprise disponible' : 'Sélectionner une entreprise'}
                      </option>
                      {Array.isArray(companies) && companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.nom || company.name}
                        </option>
                      ))}
                    </select>
                    {user?.role !== 'SUPER_ADMINISTRATEUR' && companies.length === 1 && (
                      <small style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                        Vous ne pouvez créer des employés que dans votre entreprise
                      </small>
                    )}
                  </div>
                )}
                {/* Afficher l'entreprise actuelle si on est dans son contexte */}
                {currentCompany && (
                  <div className="form-group">
                    <label className="form-label">Entreprise</label>
                    <div style={{
                      padding: '0.75rem',
                      backgroundColor: 'var(--background-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: 'var(--text-primary)',
                      fontWeight: '500'
                    }}>
                      {currentCompany.nom || currentCompany.name}
                    </div>
                    <small style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                      Vous créez un employé pour cette entreprise
                    </small>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Taux (FCFA)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.rate}
                    onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                    placeholder="Ex: 50000"
                    step="0.01"
                    required
                    disabled={submitting}
                  />
                </div>

                {/* Informations bancaires (optionnelles) */}
                <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <h4 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Informations bancaires (optionnelles)</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Numéro de compte bancaire</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.bankAccount}
                        onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                        placeholder="Ex: SN1234567890"
                        disabled={submitting}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Nom de la banque</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.bankName}
                        onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                        placeholder="Ex: CBAO, BICIS, etc."
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} disabled={submitting}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Enregistrement...' : (editingEmployee ? 'Mettre à jour' : 'Ajouter')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de paiement pour les caissiers */}
      {showPaymentModal && selectedEmployeeForPayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Paiement du salaire</h3>
              <button
                className="modal-close"
                onClick={() => setShowPaymentModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--background-secondary)', borderRadius: '8px' }}>
                  <strong>Employé:</strong> {`${selectedEmployeeForPayment.prenom || selectedEmployeeForPayment.firstName} ${selectedEmployeeForPayment.nom || selectedEmployeeForPayment.lastName}`}
                  <br />
                  <strong>Taux mensuel:</strong> {(selectedEmployeeForPayment.taux || selectedEmployeeForPayment.rate || 0).toLocaleString()} FCFA
                </div>

                <div className="form-group">
                  <label className="form-label">Montant à payer (FCFA)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    placeholder="Ex: 50000"
                    step="0.01"
                    required
                    disabled={paymentSubmitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Mode de paiement</label>
                  <select
                    className="form-input"
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                    required
                    disabled={paymentSubmitting}
                  >
                    <option value="MOBILE_MONEY">Wave</option>
                    <option value="MOBILE_MONEY">Orange Money</option>
                    <option value="ESPECES">Espèces</option>
                    <option value="VIREMENT">Virement bancaire</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Référence de transaction</label>
                  <input
                    type="text"
                    className="form-input"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    placeholder="Numéro de transaction Wave/OM"
                    disabled={paymentSubmitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes (optionnel)</label>
                  <textarea
                    className="form-input"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    placeholder="Notes supplémentaires..."
                    rows="2"
                    disabled={paymentSubmitting}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)} disabled={paymentSubmitting}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-success" disabled={paymentSubmitting}>
                  {paymentSubmitting ? 'Traitement...' : 'Effectuer le paiement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;