import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getPayslips } from '../../api/payslips';
import { getPayments, createPayment, downloadPaymentReceipt } from '../../api/payments';
import { getEmployees } from '../../api/employees';
import { formatDate } from '../../utils/formatDate';
import { generatePaymentReceiptPDF, generatePaymentsListPDF } from '../../utils/exportPDF';
import toast from 'react-hot-toast';

const Payments = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [payslips, setPayslips] = useState([]);
  const [payments, setPayments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'ESPECES',
    reference: '',
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  // Ouvrir automatiquement le modal si employeeId est dans l'URL
  useEffect(() => {
    const employeeId = searchParams.get('employeeId');
    if (employeeId && employees.length > 0 && !loading) {
      const employee = employees.find(emp => emp.id.toString() === employeeId);
      if (employee) {
        openPaymentModal(null, employee);
        // Nettoyer l'URL après ouverture du modal
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [employees, loading, searchParams]);

  const loadData = async () => {
    try {
      // Charger les données en parallèle : bulletins, paiements et employés
      const [payslipsResult, paymentsResult, employeesResult] = await Promise.allSettled([
        getPayslips().catch(error => {
          console.error('Erreur chargement bulletins:', error);
          return [];
        }),
        getPayments().catch(error => {
          console.error('Erreur chargement paiements:', error);
          return [];
        }),
        getEmployees().catch(error => {
          console.error('Erreur chargement employés:', error);
          return [];
        })
      ]);

      if (payslipsResult.status === 'fulfilled') {
        setPayslips(Array.isArray(payslipsResult.value) ? payslipsResult.value : payslipsResult.value?.payslips || payslipsResult.value?.data || []);
      }

      if (paymentsResult.status === 'fulfilled') {
        setPayments(Array.isArray(paymentsResult.value) ? paymentsResult.value : paymentsResult.value?.payments || paymentsResult.value?.data || []);
      }

      if (employeesResult.status === 'fulfilled') {
        setEmployees(Array.isArray(employeesResult.value) ? employeesResult.value : employeesResult.value?.employees || employeesResult.value?.data || []);
      }
    } catch (error) {
      console.error('Erreur générale chargement:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const openPaymentModal = (payslip = null, employee = null) => {
    if (payslip) {
      // Paiement basé sur un bulletin de paie
      setSelectedPayslip(payslip);
      setSelectedEmployee(null);

      // Calculer le montant réel du bulletin
      let amount = payslip.montantTotal || payslip.totalAmount || 0;
      if (amount === 0 && payslip.employe) {
        const emp = payslip.employe;
        const rate = emp.taux || emp.rate || 0;
        const workedDays = payslip.joursTravailles || payslip.workedDays || 30;
        amount = rate * workedDays;
      }

      setPaymentForm({
        amount: amount || '',
        method: 'ESPECES',
        reference: '',
        notes: ''
      });
    } else if (employee) {
      // Paiement direct pour un employé
      setSelectedPayslip(null);
      setSelectedEmployee(employee);
      setPaymentForm({
        amount: employee.taux || employee.rate || '',
        method: 'MOBILE_MONEY',
        reference: '',
        notes: `Paiement salaire - ${employee.prenom || employee.firstName} ${employee.nom || employee.lastName}`
      });
    }
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (!paymentForm.amount || paymentForm.amount <= 0) {
      toast.error('Le montant doit être supérieur à 0');
      return;
    }

    if (!selectedPayslip && !selectedEmployee) {
      toast.error('Aucun bulletin ou employé sélectionné');
      return;
    }

    setSubmitting(true);
    try {
      let paymentData;

      if (selectedPayslip) {
        // Paiement basé sur un bulletin de paie
        paymentData = {
          payslipId: selectedPayslip.id,
          amount: parseFloat(paymentForm.amount),
          method: paymentForm.method,
          ...(paymentForm.reference && { reference: paymentForm.reference }),
          ...(paymentForm.notes && { notes: paymentForm.notes })
        };
      } else if (selectedEmployee) {
        // Paiement direct à un employé (sans bulletin de paie)
        paymentData = {
          employeId: selectedEmployee.id,
          amount: parseFloat(paymentForm.amount),
          method: paymentForm.method,
          ...(paymentForm.reference && { reference: paymentForm.reference }),
          ...(paymentForm.notes && { notes: paymentForm.notes })
        };
      }

      await createPayment(paymentData);
      toast.success('Paiement effectué avec succès !');

      setShowPaymentModal(false);
      setSelectedPayslip(null);
      setSelectedEmployee(null);
      loadData(); // Recharger les données

    } catch (error) {
      console.error('Erreur paiement:', error);
      if (error.response?.status === 400) {
        toast.error('Données de paiement invalides');
      } else if (error.response?.status === 409) {
        toast.error('Ce bulletin a déjà été payé');
      } else {
        toast.error('Erreur lors du paiement');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const downloadReceipt = async (paymentId) => {
    try {
      // Essayer d'abord de générer le PDF côté frontend avec les données disponibles
      const payment = payments.find(p => p.id === paymentId);
      if (payment) {
        generatePaymentReceiptPDF(payment);
        toast.success('Reçu généré avec succès');
        return;
      }

      // Fallback: télécharger depuis le backend
      const blob = await downloadPaymentReceipt(paymentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recu-paiement-${paymentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Reçu téléchargé avec succès');
    } catch (error) {
      console.error('Erreur téléchargement reçu:', error);
      toast.error('Erreur lors du téléchargement du reçu');
    }
  };

  const exportPaymentsList = () => {
    try {
      if (!Array.isArray(payments) || payments.length === 0) {
        toast.error('Aucun paiement à exporter');
        return;
      }
      generatePaymentsListPDF(payments);
      toast.success('Liste des paiements exportée avec succès');
    } catch (error) {
      console.error('Erreur export liste paiements:', error);
      toast.error('Erreur lors de l\'export de la liste');
    }
  };

  const getPaymentStatus = (payslip) => {
    const payslipPayments = payments.filter(p => p.bulletinPaieId === payslip.id || p.payslipId === payslip.id);
    const totalPaid = payslipPayments.reduce((sum, p) => sum + (p.montant || p.amount), 0);

    // Calculer le montant réel du bulletin (avec fallback si backend ne l'a pas fait)
    let totalAmount = payslip.montantTotal || payslip.totalAmount || 0;
    if (totalAmount === 0 && payslip.employe) {
      // Calculer automatiquement si le backend n'a pas fourni de montant
      const employee = payslip.employe;
      const rate = employee.taux || employee.rate || 0;
      const workedDays = payslip.joursTravailles || payslip.workedDays || 30;
      totalAmount = rate * workedDays;
    }

    // Si le montant total est toujours 0, considérer comme impayé
    if (totalAmount === 0) {
      return { status: 'IMPAYE', color: '#ef4444' };
    }

    if (totalPaid >= totalAmount) return { status: 'PAYE', color: '#10b981' };
    if (totalPaid > 0) return { status: 'PARTIELLEMENT_PAYE', color: '#f59e0b' };
    return { status: 'IMPAYE', color: '#ef4444' };
  };

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Gestion des paiements</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Chargement des données de paiement...
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Gestion des paiements</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Gérez les paiements des employés et consultez l'historique
          </p>
        </div>
      </div>

      {/* Section Employés - Paiements directs */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Employés ({Array.isArray(employees) ? employees.length : 0})</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Effectuer des paiements directs aux employés
          </p>
        </div>
        <div style={{ overflowX: 'auto' }}>
          {employees.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
              <h3>Aucun employé trouvé</h3>
              <p>Vous devez d'abord créer des employés avant de pouvoir effectuer des paiements.</p>
              <p style={{ marginTop: '1rem' }}>
                <button onClick={() => navigate('/employees')} className="btn btn-primary">Aller à la gestion des employés</button>
              </p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom complet</th>
                  <th>Poste</th>
                  <th>Taux (FCFA)</th>
                  <th>Type de contrat</th>
                  <th>Informations bancaires</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(employees) && employees.map((employee) => (
                <tr key={employee.id}>
                  <td>{`${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim()}</td>
                  <td>{employee.poste || employee.position || '-'}</td>
                  <td>{employee.taux || employee.rate ? `${parseFloat(employee.taux || employee.rate).toLocaleString()} FCFA` : '-'}</td>
                  <td>
                    <span className={`status-badge ${employee.typeContrat || employee.contractType}`}>
                      {employee.typeContrat === 'TEMPS_PLEIN' || employee.contractType === 'TEMPS_PLEIN' ? 'Temps plein' :
                       employee.typeContrat === 'TEMPS_PARTIEL' || employee.contractType === 'TEMPS_PARTIEL' ? 'Temps partiel' :
                       employee.typeContrat === 'CONTRAT' || employee.contractType === 'CONTRAT' ? 'Contrat' : '-'}
                    </span>
                  </td>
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
                    <button
                      className="btn btn-sm btn-success"
                      onClick={() => openPaymentModal(null, employee)}
                    >
                      💰 Payer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Section Bulletins de paie */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Bulletins de paie ({Array.isArray(payslips) ? payslips.length : 0})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Employé</th>
                <th>Période</th>
                <th>Montant total</th>
                <th>Statut paiement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(payslips) && payslips.map((payslip) => {
                const paymentStatus = getPaymentStatus(payslip);
                const employee = payslip.employe || payslip.employee;
                const payRun = payslip.cyclePaie || payslip.payRun;

                return (
                  <tr key={payslip.id}>
                    <td>
                      {employee ? `${employee.prenom || employee.firstName} ${employee.nom || employee.lastName}` : 'Employé inconnu'}
                    </td>
                    <td>
                      {payRun ? `${payRun.mois || payRun.month || 'N/A'}/${payRun.annee || payRun.year || 'N/A'}` : 'Hors cycle'}
                    </td>
                    <td>{(() => {
                      let totalAmount = payslip.montantTotal || payslip.totalAmount || 0;
                      if (totalAmount === 0 && employee && (employee.taux || employee.rate)) {
                        const rate = employee.taux || employee.rate;
                        const workedDays = payslip.joursTravailles || payslip.workedDays || 30;
                        totalAmount = rate * workedDays;
                      }
                      return totalAmount.toLocaleString();
                    })()} FCFA</td>
                    <td>
                      <span style={{
                        background: paymentStatus.color + '20',
                        color: paymentStatus.color,
                        padding: '0.25rem 0.5rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        fontWeight: '500'
                      }}>
                        {paymentStatus.status === 'PAYE' ? 'Payé' :
                         paymentStatus.status === 'PARTIELLEMENT_PAYE' ? 'Partiellement payé' : 'Impayé'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => openPaymentModal(payslip)}
                        disabled={paymentStatus.status === 'PAYE'}
                      >
                        Payer
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section Historique des paiements */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="card-title">Historique des paiements ({Array.isArray(payments) ? payments.length : 0})</h3>
            {Array.isArray(payments) && payments.length > 0 && (
              <button className="btn btn-secondary" onClick={exportPaymentsList}>
                📄 Exporter la liste
              </button>
            )}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Employé</th>
                <th>Montant</th>
                <th>Méthode</th>
                <th>Référence</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(payments) && payments.map((payment) => {
                const payslip = payment.bulletinPaie || payment.payslip;
                const employee = payslip?.employe || payslip?.employee || payment.employe || payment.employee;

                return (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.creeLe || payment.createdAt)}</td>
                    <td>
                      {employee ? `${employee.prenom || employee.firstName} ${employee.nom || employee.lastName}` : 'N/A'}
                    </td>
                    <td>{(payment.montant || payment.amount).toLocaleString()} FCFA</td>
                    <td>
                      <span className={`status-badge ${payment.methode || payment.method}`}>
                        {payment.methode === 'ESPECES' || payment.method === 'ESPECES' ? 'Espèces' :
                         payment.methode === 'VIREMENT' || payment.method === 'VIREMENT' ? 'Virement' :
                         payment.methode === 'MOBILE_MONEY' || payment.method === 'MOBILE_MONEY' ? 'Mobile Money' : payment.methode || payment.method}
                      </span>
                    </td>
                    <td>{payment.reference || '-'}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => downloadReceipt(payment.id)}
                      >
                        📄 Reçu
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de paiement */}
      {showPaymentModal && selectedPayslip && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {selectedPayslip ? 'Payer un bulletin de paie' : 'Paiement direct à un employé'}
              </h3>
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
                  {selectedPayslip ? (
                    <>
                      <strong>Bulletin de paie:</strong> {selectedPayslip.employe ?
                        `${selectedPayslip.employe.prenom} ${selectedPayslip.employe.nom}` :
                        'Employé inconnu'}
                      <br />
                      <strong>Montant total:</strong> {(() => {
                        let totalAmount = selectedPayslip.montantTotal || selectedPayslip.totalAmount || 0;
                        if (totalAmount === 0 && selectedPayslip.employe) {
                          const emp = selectedPayslip.employe;
                          const rate = emp.taux || emp.rate || 0;
                          const workedDays = selectedPayslip.joursTravailles || selectedPayslip.workedDays || 30;
                          totalAmount = rate * workedDays;
                        }
                        return totalAmount.toLocaleString();
                      })()} FCFA
                    </>
                  ) : selectedEmployee ? (
                    <>
                      <strong>Paiement direct à:</strong> {`${selectedEmployee.prenom || selectedEmployee.firstName} ${selectedEmployee.nom || selectedEmployee.lastName}`}
                      <br />
                      <strong>Taux mensuel:</strong> {(selectedEmployee.taux || selectedEmployee.rate || 0).toLocaleString()} FCFA
                    </>
                  ) : null}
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
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Méthode de paiement</label>
                  <select
                    className="form-input"
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                    required
                    disabled={submitting}
                  >
                    <option value="ESPECES">Espèces</option>
                    <option value="VIREMENT">Virement bancaire</option>
                    <option value="MOBILE_MONEY">Mobile Money</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Référence (optionnel)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    placeholder="Numéro de transaction, chèque, etc."
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes (optionnel)</label>
                  <textarea
                    className="form-input"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    placeholder="Notes supplémentaires..."
                    rows="3"
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)} disabled={submitting}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? 'Traitement...' : 'Effectuer le paiement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;