import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPayslips, downloadPayslipPDF } from '../../api/payslips';
import { formatDate } from '../../utils/formatDate';
import { generatePayslipPDF, generatePaymentsListPDF, generatePayrunPayslipsPDF } from '../../utils/exportPDF';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';

const Payslips = () => {
  const [searchParams] = useSearchParams();
  const cycleId = searchParams.get('cycle');
  const { user } = useAuth();

  const [payslips, setPayslips] = useState([]);
  const [filteredPayslips, setFilteredPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [cycleName, setCycleName] = useState('');

  useEffect(() => {
    loadPayslips();
  }, []);

  useEffect(() => {
    if (cycleId && Array.isArray(payslips) && payslips.length > 0) {
      const filtered = payslips.filter(payslip => payslip.cyclePaieId === cycleId || payslip.payRunId === cycleId);
      setFilteredPayslips(filtered);
      setCycleName(`Cycle ${cycleId}`);
    } else {
      setFilteredPayslips(Array.isArray(payslips) ? payslips : []);
      setCycleName('');
    }
  }, [cycleId, payslips]);

  const loadPayslips = async () => {
    try {
      setError(null);
      const data = await getPayslips();
      let payslipsData = Array.isArray(data) ? data : data?.payslips || data?.data || [];

      // Filtrer par entreprise si l'utilisateur a une entreprise assignée
      if (user?.entrepriseId) {
        payslipsData = payslipsData.filter(payslip =>
          payslip.employe?.entrepriseId === user.entrepriseId ||
          payslip.employee?.companyId === user.entrepriseId
        );
      }

      setPayslips(payslipsData);
    } catch (error) {
      console.error('Erreur lors du chargement des bulletins:', error);
      const errorMessage = error.response?.status === 403
        ? 'Accès refusé - vous n\'avez pas les permissions pour voir les bulletins'
        : error.response?.status === 404
        ? 'Aucun bulletin de paie trouvé'
        : 'Erreur lors du chargement des bulletins';
      setError(errorMessage);
      toast.error(errorMessage);
      setPayslips([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (payslip) => {
    setSelectedPayslip(payslip);
    setShowModal(true);
  };

  const handleDownloadPDF = async (id) => {
    try {
      // Essayer d'abord de générer le PDF côté frontend avec les données disponibles
      const payslip = payslips.find(p => p.id === id);
      if (payslip) {
        generatePayslipPDF(payslip);
        toast.success('PDF généré avec succès');
        return;
      }

      // Fallback: télécharger depuis le backend
      const pdfBlob = await downloadPayslipPDF(id);
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bulletin-paie-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('PDF téléchargé avec succès');
    } catch (error) {
      console.error('Erreur lors du téléchargement:', error);
      toast.error('Erreur lors du téléchargement du PDF');
    }
  };

  const exportPayslipsList = () => {
    try {
      if (!Array.isArray(filteredPayslips) || filteredPayslips.length === 0) {
        toast.error('Aucun bulletin à exporter');
        return;
      }
      // Utiliser la fonction generatePaymentsListPDF mais adapter pour les bulletins
      generatePaymentsListPDF(filteredPayslips.map(p => ({
        ...p,
        amount: p.netSalary,
        montant: p.netSalary,
        method: 'VIREMENT',
        methode: 'VIREMENT',
        employee: { prenom: p.employeeName?.split(' ')[0] || '', nom: p.employeeName?.split(' ')[1] || '' },
        employe: { prenom: p.employeeName?.split(' ')[0] || '', nom: p.employeeName?.split(' ')[1] || '' },
        createdAt: p.generatedDate,
        date: p.generatedDate
      })));
      toast.success('Liste des bulletins exportée avec succès');
    } catch (error) {
      console.error('Erreur export liste bulletins:', error);
      toast.error('Erreur lors de l\'export de la liste');
    }
  };

  const exportCompletePayrunPDF = () => {
    try {
      if (!Array.isArray(filteredPayslips) || filteredPayslips.length === 0) {
        toast.error('Aucun bulletin à exporter');
        return;
      }
      generatePayrunPayslipsPDF(filteredPayslips, cycleName || 'Cycle de paie');
      toast.success('Bulletins complets exportés avec succès');
    } catch (error) {
      console.error('Erreur export bulletins complets:', error);
      toast.error('Erreur lors de l\'export des bulletins complets');
    }
  };

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Bulletins de paie</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <div style={{ marginBottom: '1rem' }}>Chargement des bulletins...</div>
          <div className="spinner" style={{
            width: '40px',
            height: '40px',
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #3498db',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto'
          }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ marginBottom: '0.5rem' }}>Bulletins de paie</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Gérez et consultez les bulletins de paie de vos employés
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="card-title">
                Bulletins de paie {cycleName ? `- ${cycleName}` : '- Tous les cycles'} ({Array.isArray(filteredPayslips) ? filteredPayslips.length : 0})
              </h3>
              {cycleId && (
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Affichage des bulletins pour le cycle sélectionné
                  <button
                    className="btn btn-sm btn-link"
                    onClick={() => window.location.href = '/payslips'}
                    style={{ marginLeft: '1rem', textDecoration: 'underline' }}
                  >
                    Voir tous les bulletins
                  </button>
                </p>
              )}
            </div>
            {Array.isArray(filteredPayslips) && filteredPayslips.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={exportPayslipsList}>
                  📋 Exporter la liste
                </button>
                {cycleId && (
                  <button className="btn btn-primary" onClick={exportCompletePayrunPDF}>
                    📄 Exporter tous les bulletins
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div style={{ padding: '1rem', background: '#ffebee', border: '1px solid #f44336', borderRadius: '8px', margin: '1rem', color: '#c62828' }}>
            <strong>Erreur:</strong> {error}
          </div>
        )}

        <div style={{ overflowX: 'auto' }}>
          {filteredPayslips.length === 0 && !error ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📄</div>
              <h3>
                {cycleId ? 'Aucun bulletin trouvé pour ce cycle' : 'Aucun bulletin de paie trouvé'}
              </h3>
              <p>
                {cycleId
                  ? 'Les bulletins de paie pour ce cycle apparaîtront ici une fois générés.'
                  : 'Les bulletins de paie apparaîtront ici une fois qu\'un cycle de paie aura été traité.'
                }
              </p>
              {cycleId && (
                <p style={{ marginTop: '1rem' }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => window.location.href = '/payslips'}
                  >
                    Voir tous les bulletins
                  </button>
                </p>
              )}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employé</th>
                  <th>Période</th>
                  <th>Salaire brut</th>
                  <th>Salaire net</th>
                  <th>Déductions</th>
                  <th>Statut</th>
                  <th>Date de génération</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(filteredPayslips) && filteredPayslips.map((payslip) => {
                  // Mapping des données depuis l'API backend
                  const employee = payslip.employe || payslip.employee;
                  const employeeName = employee ?
                    `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() :
                    'N/A';

                  const payRun = payslip.cyclePaie || payslip.payRun;
                  const period = payRun ?
                    `${payRun.mois || payRun.month || 'N/A'}/${payRun.annee || payRun.year || 'N/A'}` :
                    'N/A';

                  // Essayer de calculer le salaire si les données sont manquantes
                  let grossSalary = payslip.salaireBrut || payslip.grossSalary || payslip.montantTotal || payslip.totalAmount || 0;
                  let netSalary = payslip.salaireNet || payslip.netSalary || 0;
                  let deductions = payslip.deductions || 0;

                  // Si le salaire brut est 0 mais que l'employé a un taux, calculer approximativement
                  if (grossSalary === 0 && employee && (employee.taux || employee.rate)) {
                    const rate = employee.taux || employee.rate;
                    const workedDays = payslip.joursTravailles || payslip.workedDays || 30;
                    grossSalary = rate * workedDays; // Approximation simple
                    deductions = grossSalary * 0.055; // CNSS 5.5%
                    netSalary = grossSalary - deductions;
                  }
                  const status = payslip.statut || payslip.status || 'en_attente';
                  const generatedDate = payslip.dateGeneration || payslip.generatedDate || payslip.creeLe || payslip.createdAt;

                  return (
                    <tr key={payslip.id}>
                      <td>{employeeName}</td>
                      <td>{period}</td>
                      <td>{grossSalary.toLocaleString()} FCFA</td>
                      <td>{netSalary.toLocaleString()} FCFA</td>
                      <td>{deductions.toLocaleString()} FCFA</td>
                      <td>
                        <span className={`status-badge ${status}`}>
                          {status === 'generated' || status === 'GENERE' ? 'Généré' :
                           status === 'en_attente' || status === 'PENDING' ? 'En attente' : status}
                        </span>
                      </td>
                      <td>{formatDate(generatedDate)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleViewDetails(payslip)}
                          >
                            Détails
                          </button>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleDownloadPDF(payslip.id)}
                          >
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Modal for payslip details */}
      {showModal && selectedPayslip && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
               <h3>Details du bulletin - {(() => {
                 const employee = selectedPayslip.employe || selectedPayslip.employee;
                 return employee ?
                   `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() :
                   'N/A';
               })()}</h3>
               <button
                 className="modal-close"
                 onClick={() => setShowModal(false)}
               >
                 ×
               </button>
             </div>
            <div className="modal-body">
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                 <div>
                   <h4>Informations générales</h4>
                   {(() => {
                     const employee = selectedPayslip.employe || selectedPayslip.employee;
                     return (
                       <>
                         <p><strong>Employé:</strong> {employee ?
                           `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() :
                           'N/A'}</p>
                         <p><strong>Poste:</strong> {employee?.poste || employee?.position || 'N/A'}</p>
                         <p><strong>Type de contrat:</strong> {employee?.typeContrat || employee?.contractType || 'N/A'}</p>
                         <p><strong>Taux:</strong> {employee?.taux || employee?.rate ? `${(employee.taux || employee.rate).toLocaleString()} FCFA` : 'N/A'}</p>
                       </>
                     );
                   })()}
                   <p><strong>Période:</strong> {(() => {
                     const payRun = selectedPayslip.cyclePaie || selectedPayslip.payRun;
                     return payRun ?
                       `${payRun.mois || payRun.month || 'N/A'}/${payRun.annee || payRun.year || 'N/A'}` :
                       'N/A';
                   })()}</p>
                   <p><strong>Jours travaillés:</strong> {selectedPayslip.joursTravailles || selectedPayslip.workedDays || 'N/A'}</p>
                   <p><strong>Date de génération:</strong> {formatDate(selectedPayslip.dateGeneration || selectedPayslip.generatedDate || selectedPayslip.creeLe || selectedPayslip.createdAt) || 'N/A'}</p>
                   <p><strong>Statut:</strong> {(() => {
                     const status = selectedPayslip.statut || selectedPayslip.status || 'en_attente';
                     return status === 'generated' || status === 'GENERE' ? 'Généré' :
                            status === 'en_attente' || status === 'PENDING' ? 'En attente' :
                            status === 'PAYE' ? 'Payé' : status;
                   })()}</p>
                 </div>
                 <div>
                   <h4>Détails financiers</h4>
                   {(() => {
                     // Utiliser les données du backend si disponibles, sinon calculer
                     const employee = selectedPayslip.employe || selectedPayslip.employee;
                     let grossSalary = selectedPayslip.salaireBrut || selectedPayslip.grossSalary || selectedPayslip.montantTotal || selectedPayslip.totalAmount || 0;
                     let netSalary = selectedPayslip.salaireNet || selectedPayslip.netSalary || 0;
                     let deductions = selectedPayslip.deductions || 0;

                     // Calcul automatique si données manquantes (fallback)
                     if (grossSalary === 0 && employee && (employee.taux || employee.rate)) {
                       const rate = employee.taux || employee.rate;
                       const workedDays = selectedPayslip.joursTravailles || selectedPayslip.workedDays || 30;
                       grossSalary = rate * workedDays;
                       deductions = grossSalary * 0.055; // CNSS 5.5%
                       netSalary = grossSalary - deductions;
                     }

                     return (
                       <>
                         <p><strong>Salaire brut:</strong> {grossSalary.toLocaleString()} FCFA</p>
                         <p><strong>Déductions:</strong> {deductions.toLocaleString()} FCFA</p>
                         <p><strong>Salaire net:</strong> {netSalary.toLocaleString()} FCFA</p>
                         {selectedPayslip.heuresTravaillees && (
                           <p><strong>Heures travaillées:</strong> {selectedPayslip.heuresTravaillees.toFixed(2)}h</p>
                         )}
                       </>
                     );
                   })()}
                 </div>
               </div>

              <div style={{ marginTop: '2rem' }}>
                <h4>Répartition des déductions</h4>
                <div style={{ backgroundColor: 'var(--background-secondary)', padding: '1rem', borderRadius: '8px' }}>
                  {(() => {
                    // Utiliser les données du backend si disponibles
                    const employee = selectedPayslip.employe || selectedPayslip.employee;
                    let grossSalary = selectedPayslip.salaireBrut || selectedPayslip.grossSalary || selectedPayslip.montantTotal || selectedPayslip.totalAmount || 0;
                    let deductions = selectedPayslip.deductions || 0;

                    // Calcul automatique si données manquantes (fallback)
                    if (grossSalary === 0 && employee && (employee.taux || employee.rate)) {
                      const rate = employee.taux || employee.rate;
                      const workedDays = selectedPayslip.joursTravailles || selectedPayslip.workedDays || 30;
                      grossSalary = rate * workedDays;
                      deductions = grossSalary * 0.055; // CNSS 5.5%
                    }

                    const cnss = grossSalary * 0.055;
                    const irpp = deductions - cnss; // IRPP estimé

                    return (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span>CNSS (5.5%):</span>
                          <span>{cnss.toLocaleString()} FCFA</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span>IRPP (estimé):</span>
                          <span>{Math.max(0, irpp).toLocaleString()} FCFA</span>
                        </div>
                        <hr style={{ borderColor: 'var(--border-color)' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                          <span>Total déductions:</span>
                          <span>{deductions.toLocaleString()} FCFA</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-primary"
                onClick={() => handleDownloadPDF(selectedPayslip.id)}
              >
                Télécharger PDF
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payslips;