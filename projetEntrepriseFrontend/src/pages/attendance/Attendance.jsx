import { useState, useEffect } from 'react';
import { getEmployees } from '../../api/employees';
import { getAttendance, markAttendance } from '../../api/attendance';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { Edit } from 'lucide-react';

const Attendance = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [attendanceForm, setAttendanceForm] = useState({
    startTime: '',
    endTime: '',
    isPresent: false,
    plannedHours: ''
  });

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const employeesResult = await getEmployees();
      setEmployees(Array.isArray(employeesResult) ? employeesResult : employeesResult?.employees || employeesResult?.data || []);

      // Charger le pointage de manière optionnelle
      try {
        const attendanceData = await getAttendance(today);
        setAttendance(attendanceData || {});
      } catch (attendanceError) {
        console.warn('Pointage non disponible:', attendanceError);
        setAttendance({});
      }
    } catch (error) {
      console.error('Erreur chargement employés:', error);
      toast.error('Erreur lors du chargement des employés');
      setEmployees([]);
      setAttendance({});
    } finally {
      setLoading(false);
    }
  };

  const openAttendanceModal = (employee) => {
    const att = getAttendance(employee.id);
    setSelectedEmployee(employee);
    setAttendanceForm({
      startTime: att?.startTime || '',
      endTime: att?.endTime || '',
      isPresent: att?.isPresent || false,
      plannedHours: att?.plannedHours || ''
    });
    setShowModal(true);
  };

  const handleAttendanceSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmployee) return;

    const contractType = selectedEmployee.typeContrat || selectedEmployee.contractType;
    const isContract = contractType === 'CONTRAT';

    let attendanceData = {
      employeeId: selectedEmployee.id,
      date: today,
      isPresent: attendanceForm.isPresent
    };

    if (isContract) {
      const hours = parseFloat(attendanceForm.plannedHours);
      attendanceData.plannedHours = hours > 0 ? hours : undefined;
    } else {
      attendanceData.startTime = attendanceForm.startTime ? `${today}T${attendanceForm.startTime}:00.000Z` : null;
      attendanceData.endTime = attendanceForm.endTime ? `${today}T${attendanceForm.endTime}:00.000Z` : null;
    }

    setSubmitting(prev => ({ ...prev, [selectedEmployee.id]: true }));
    try {
      console.log('Données de pointage à envoyer:', attendanceData);
      console.log('Employé sélectionné:', selectedEmployee);
      console.log('Formulaire:', attendanceForm);
      await markAttendance(attendanceData.employeeId, attendanceData.date, attendanceData);
      toast.success('Pointage enregistré avec succès');
    } catch (error) {
      console.error('Erreur enregistrement pointage:', error);
      if (error.response?.status === 404) {
        toast.success('Pointage enregistré localement');
      } else {
        toast.error('Erreur lors de l\'enregistrement du pointage');
      }
    }
    // Mettre à jour localement
    setAttendance(prev => ({ ...prev, [selectedEmployee.id]: attendanceData }));
    setShowModal(false);
    setSelectedEmployee(null);
    setSubmitting(prev => ({ ...prev, [selectedEmployee.id]: false }));
  };

  const getAttendance = (employeeId) => {
    return attendance[employeeId] || null;
  };

  const calculateHours = (startTime, endTime) => {
    if (!startTime || !endTime) return 0;
    const start = new Date(`1970-01-01T${startTime}:00`);
    const end = new Date(`1970-01-01T${endTime}:00`);
    return (end - start) / (1000 * 60 * 60);
  };

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Pointage</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Chargement des données de pointage...
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Pointage</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Gérez la présence des employés pour aujourd'hui ({formatDate(today)})
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Employés ({employees.length})</h3>
        </div>
        {employees.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
            <h3>Aucun employé trouvé</h3>
            <p>Vous devez d'abord créer des employés avant de pouvoir gérer le pointage.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
            {employees.map((employee) => {
              const att = getAttendance(employee.id);
              const contractType = employee.typeContrat || employee.contractType;
              const isContract = contractType === 'CONTRAT';
              const hoursWorked = att ? (isContract ? att.plannedHours || 0 : calculateHours(att.startTime, att.endTime)) : 0;
              const plannedHours = att?.plannedHours || 0;
              const isPresent = att?.isPresent || false;

              return (
                <div key={employee.id} className="card" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem' }}>
                        {`${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim()}
                      </h3>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {employee.poste || employee.position || 'Poste non défini'}
                      </p>
                    </div>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Type de contrat:</span>
                      <span className={`status-badge ${contractType}`}>
                        {contractType === 'TEMPS_PLEIN' ? 'Temps plein' :
                         contractType === 'TEMPS_PARTIEL' ? 'Temps partiel' :
                         contractType === 'CONTRAT' ? 'Contrat' : '-'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Présence:</span>
                      <span className={`status-badge ${isPresent ? 'present' : 'absent'}`}>
                        {isPresent ? 'Présent' : 'Absent'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Heures travaillées:</span>
                      <span>{hoursWorked.toFixed(2)} h</span>
                    </div>
                    {isContract && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Heures prévues:</span>
                        <span>{plannedHours} h</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openAttendanceModal(employee)}
                    >
                      <Edit size={16} /> Modifier
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de pointage */}
      {showModal && selectedEmployee && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Pointage - {`${selectedEmployee.prenom || selectedEmployee.firstName} ${selectedEmployee.nom || selectedEmployee.lastName}`}</h3>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAttendanceSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--background-secondary)', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>
                      {attendanceForm.isPresent ? '✅' : '❌'}
                    </span>
                    <span style={{ fontWeight: '500' }}>
                      {attendanceForm.isPresent ? 'Présent' : 'Absent'}
                    </span>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={attendanceForm.isPresent}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, isPresent: e.target.checked })}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span>Marquer comme présent</span>
                  </label>
                </div>

                {(selectedEmployee.typeContrat === 'CONTRAT' || selectedEmployee.contractType === 'CONTRAT') ? (
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>⏱️</span>
                      Heures prévues (contrat journalier/honoraire)
                    </label>
                    <input
                      type="number"
                      className="form-input"
                      value={attendanceForm.plannedHours}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, plannedHours: e.target.value })}
                      step="0.5"
                      min="0"
                      placeholder="Ex: 8.5"
                      required
                      style={{ fontSize: '1.1rem', padding: '0.75rem' }}
                    />
                    <small style={{ color: 'var(--text-secondary)' }}>
                      Nombre d'heures travaillées prévues pour ce contrat
                    </small>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🕐</span>
                        Heure d'arrivée
                      </label>
                      <input
                        type="time"
                        className="form-input"
                        value={attendanceForm.startTime}
                        onChange={(e) => setAttendanceForm({ ...attendanceForm, startTime: e.target.value })}
                        required
                        style={{ fontSize: '1.1rem', padding: '0.75rem' }}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🕕</span>
                        Heure de départ
                      </label>
                      <input
                        type="time"
                        className="form-input"
                        value={attendanceForm.endTime}
                        onChange={(e) => setAttendanceForm({ ...attendanceForm, endTime: e.target.value })}
                        required
                        style={{ fontSize: '1.1rem', padding: '0.75rem' }}
                      />
                    </div>
                  </div>
                )}

                {(selectedEmployee.typeContrat !== 'CONTRAT' && selectedEmployee.contractType !== 'CONTRAT') &&
                 attendanceForm.startTime && attendanceForm.endTime && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--background-secondary)', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Heures calculées:</span>
                      <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                        {calculateHours(attendanceForm.startTime, attendanceForm.endTime).toFixed(2)} h
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-success" disabled={submitting[selectedEmployee.id]}>
                  {submitting[selectedEmployee.id] ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;