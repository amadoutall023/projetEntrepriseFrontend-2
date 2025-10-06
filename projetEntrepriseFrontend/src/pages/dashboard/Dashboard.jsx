import { useState, useEffect } from 'react';
import { getDashboardData, getPaymentDistribution } from '../../api/dashboard';
import { formatDate } from '../../utils/formatDate';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [salaryChart, setSalaryChart] = useState(null);
  const [paymentDistribution, setPaymentDistribution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingStates, setLoadingStates] = useState({
    stats: true,
    salaryChart: true,
    paymentDistribution: true
  });

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        // Charger les données combinées (stats + graphique salaires) et la répartition des paiements en parallèle
        const [dashboardResult, paymentResult] = await Promise.allSettled([
          getDashboardData().catch(error => {
            console.error('Erreur chargement données dashboard:', error);
            return {
              stats: { totalEmployees: 0, totalCompanies: 0, totalPayruns: 0, totalSalary: 0 },
              salaryChart: null
            };
          }),
          getPaymentDistribution().catch(error => {
            console.error('Erreur chargement répartition paiements:', error);
            return null;
          })
        ]);

        // Mettre à jour les états avec les résultats
        if (dashboardResult.status === 'fulfilled') {
          setStats(dashboardResult.value.stats);
          setSalaryChart(dashboardResult.value.salaryChart);
        } else {
          setStats({ totalEmployees: 0, totalCompanies: 0, totalPayruns: 0, totalSalary: 0 });
          setSalaryChart(null);
        }
        setLoadingStates(prev => ({ ...prev, stats: false, salaryChart: false }));

        if (paymentResult.status === 'fulfilled') {
          setPaymentDistribution(paymentResult.value);
        } else {
          setPaymentDistribution(null);
        }
        setLoadingStates(prev => ({ ...prev, paymentDistribution: false }));

      } catch (error) {
        console.error('Erreur générale chargement dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="fade-in">
        <h1>Dashboard</h1>
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <div style={{ marginBottom: '1rem' }}>khar ko Chargement des données...</div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{
              padding: '0.5rem 1rem',
              background: loadingStates.stats ? '#f0f0f0' : '#d4edda',
              borderRadius: '20px',
              fontSize: '0.9rem',
              color: loadingStates.stats ? '#666' : '#155724'
            }}>
              {loadingStates.stats ? '📊 Chargement stats...' : '✅ Stats chargées'}
            </div>
            <div style={{
              padding: '0.5rem 1rem',
              background: loadingStates.salaryChart ? '#f0f0f0' : '#d4edda',
              borderRadius: '20px',
              fontSize: '0.9rem',
              color: loadingStates.salaryChart ? '#666' : '#155724'
            }}>
              {loadingStates.salaryChart ? '📈 Chargement graphique...' : '✅ Graphique chargé'}
            </div>
            <div style={{
              padding: '0.5rem 1rem',
              background: loadingStates.paymentDistribution ? '#f0f0f0' : '#d4edda',
              borderRadius: '20px',
              fontSize: '0.9rem',
              color: loadingStates.paymentDistribution ? '#666' : '#155724'
            }}>
              {loadingStates.paymentDistribution ? '🥧 Chargement paiements...' : '✅ Paiements chargés'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ padding: '2rem 0' }}>
      <div className="dashboard-header gradient-bg" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '20px',
        padding: '3rem 2rem',
        color: 'white',
        marginBottom: '3rem',
        boxShadow: '0 15px 35px rgba(102, 126, 234, 0.3)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '200px',
          height: '200px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%',
          filter: 'blur(40px)'
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: '-30%',
          left: '-5%',
          width: '150px',
          height: '150px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%',
          filter: 'blur(30px)'
        }}></div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ fontSize: '3rem' }}>📊</div>
            <div>
              <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2.5rem', fontWeight: 'bold' }}>
                Dashboard Administrateur
              </h1>
              <p style={{ margin: 0, opacity: 0.9, fontSize: '1.2rem' }}>
                Vue d'ensemble de votre entreprise - {formatDate(new Date().toISOString())}
              </p>
            </div>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2rem',
            marginTop: '2rem',
            flexWrap: 'wrap'
          }}>
            <div style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '15px',
              padding: '1rem 1.5rem',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)'
            }}>
              <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>Statut système</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#4ade80' }}>🟢 Opérationnel</div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '15px',
              padding: '1rem 1.5rem',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)'
            }}>
              <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>Dernière mise à jour</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>À l'instant</div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '15px',
              padding: '1rem 1.5rem',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)'
            }}>
              <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>Version</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>v2.1.0</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '2rem',
        marginTop: '2rem'
      }}>
        <div className="kpi-card kpi-card-1" style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '20px',
          padding: '2rem',
          color: 'white',
          boxShadow: '0 15px 35px rgba(102, 126, 234, 0.3)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          cursor: 'pointer',
          border: 'none'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'translateY(-5px)';
          e.target.style.boxShadow = '0 20px 40px rgba(102, 126, 234, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 15px 35px rgba(102, 126, 234, 0.3)';
        }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '3rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {stats?.totalEmployees ?? 0}
              </div>
              <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Employés actifs</div>
            </div>
            <div style={{ fontSize: '4rem', opacity: 0.8 }}>👥</div>
          </div>
          <div style={{
            width: '100%',
            height: '4px',
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '2px',
            marginTop: '1rem'
          }}>
            <div style={{
              width: `${Math.min((stats?.totalEmployees ?? 0) / 50 * 100, 100)}%`,
              height: '100%',
              background: 'white',
              borderRadius: '2px',
              transition: 'width 0.5s ease'
            }}></div>
          </div>
        </div>

        <div className="kpi-card kpi-card-2" style={{
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          borderRadius: '20px',
          padding: '2rem',
          color: 'white',
          boxShadow: '0 15px 35px rgba(245, 87, 108, 0.3)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          cursor: 'pointer',
          border: 'none'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'translateY(-5px)';
          e.target.style.boxShadow = '0 20px 40px rgba(245, 87, 108, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 15px 35px rgba(245, 87, 108, 0.3)';
        }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '3rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {stats?.totalCompanies ?? 0}
              </div>
              <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Entreprises</div>
            </div>
            <div style={{ fontSize: '4rem', opacity: 0.8 }}>🏢</div>
          </div>
          <div style={{
            width: '100%',
            height: '4px',
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '2px',
            marginTop: '1rem'
          }}>
            <div style={{
              width: `${Math.min((stats?.totalCompanies ?? 0) / 20 * 100, 100)}%`,
              height: '100%',
              background: 'white',
              borderRadius: '2px',
              transition: 'width 0.5s ease'
            }}></div>
          </div>
        </div>

        <div className="kpi-card kpi-card-3" style={{
          background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
          borderRadius: '20px',
          padding: '2rem',
          color: 'white',
          boxShadow: '0 15px 35px rgba(79, 172, 254, 0.3)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          cursor: 'pointer',
          border: 'none'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'translateY(-5px)';
          e.target.style.boxShadow = '0 20px 40px rgba(79, 172, 254, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 15px 35px rgba(79, 172, 254, 0.3)';
        }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '3rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {stats?.totalPayruns ?? 0}
              </div>
              <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Cycles de paie</div>
            </div>
            <div style={{ fontSize: '4rem', opacity: 0.8 }}>📊</div>
          </div>
          <div style={{
            width: '100%',
            height: '4px',
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '2px',
            marginTop: '1rem'
          }}>
            <div style={{
              width: `${Math.min((stats?.totalPayruns ?? 0) / 30 * 100, 100)}%`,
              height: '100%',
              background: 'white',
              borderRadius: '2px',
              transition: 'width 0.5s ease'
            }}></div>
          </div>
        </div>

        <div className="kpi-card kpi-card-4" style={{
          background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
          borderRadius: '20px',
          padding: '2rem',
          color: 'white',
          boxShadow: '0 15px 35px rgba(67, 233, 123, 0.3)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          cursor: 'pointer',
          border: 'none'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'translateY(-5px)';
          e.target.style.boxShadow = '0 20px 40px rgba(67, 233, 123, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 15px 35px rgba(67, 233, 123, 0.3)';
        }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '2.2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {stats?.totalSalary ? `${(stats.totalSalary / 1000000).toFixed(1)}M` : '0M'}
              </div>
              <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Masse salariale</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.7, marginTop: '0.25rem' }}>
                {stats?.totalSalary ? `${stats.totalSalary.toLocaleString()} FCFA` : '0 FCFA'}
              </div>
            </div>
            <div style={{ fontSize: '4rem', opacity: 0.8 }}>💰</div>
          </div>
          <div style={{
            width: '100%',
            height: '4px',
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '2px',
            marginTop: '1rem'
          }}>
            <div style={{
              width: `${Math.min((stats?.totalSalary ?? 0) / 50000000 * 100, 100)}%`,
              height: '100%',
              background: 'white',
              borderRadius: '2px',
              transition: 'width 0.5s ease'
            }}></div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '3rem' }}>
        <div className="card chart-card-1" style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          border: 'none',
          boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)'
        }}>
          <div className="card-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
            <h3 className="card-title" style={{ color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              📈 Évolution de la masse salariale
            </h3>
          </div>
          <div style={{ height: '350px', padding: '1rem' }}>
            {loadingStates.salaryChart ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '1.1rem'
              }}>
                📈 Chargement du graphique...
              </div>
            ) : salaryChart && salaryChart.labels && salaryChart.data ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salaryChart.labels.map((label, index) => ({ month: label, salary: salaryChart.data[index] }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.8)" fontSize={12} />
                  <YAxis stroke="rgba(255,255,255,0.8)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.95)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#333'
                    }}
                    formatter={(value) => [`${value.toLocaleString()} FCFA`, 'Masse salariale']}
                  />
                  <Line
                    type="monotone"
                    dataKey="salary"
                    stroke="#ffffff"
                    strokeWidth={3}
                    dot={{ fill: '#ffffff', strokeWidth: 2, r: 6 }}
                    activeDot={{ r: 8, stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '1.1rem'
              }}>
                Données non disponibles
              </div>
            )}
          </div>
        </div>

        <div className="card chart-card-2" style={{
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          color: 'white',
          border: 'none',
          boxShadow: '0 10px 30px rgba(245, 87, 108, 0.3)'
        }}>
          <div className="card-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
            <h3 className="card-title" style={{ color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               Répartition des paiements
            </h3>
          </div>
          <div style={{ height: '350px', padding: '1rem' }}>
            {loadingStates.paymentDistribution ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '1.1rem'
              }}>
                 Chargement de la répartition...
              </div>
            ) : paymentDistribution && paymentDistribution.labels && paymentDistribution.data ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentDistribution.labels.map((label, index) => ({ name: label, value: paymentDistribution.data[index] }))}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelStyle={{ fill: 'white', fontSize: '12px', fontWeight: 'bold' }}
                  >
                    {paymentDistribution.labels.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#FF6B6B', '#4ECDC4', '#45B7D1'][index % 3]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.95)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#333'
                    }}
                    formatter={(value) => [`${value}%`, 'Pourcentage']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '1.1rem'
              }}>
                Données non disponibles
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section des activités récentes */}
      <div className="card activities-card" style={{
        marginTop: '3rem',
        background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        border: 'none',
        boxShadow: '0 10px 30px rgba(168, 237, 234, 0.3)'
      }}>
        <div className="card-header" style={{ borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            📋 Activités récentes
          </h3>
        </div>
        <div style={{ padding: '1.5rem' }}>
          <div className="activities-list" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1rem'
          }}>
            {[
              { icon: '', action: 'Nouveau cycle de paie créé - Janvier 2024', time: 'Il y a 2 heures', color: '#667eea' },
              { icon: '', action: 'Employé ajouté: Rokhaya Diop', time: 'Il y a 4 heures', color: '#764ba2' },
              { icon: '🏢', action: 'Entreprise mise à jour: Santé Plus', time: 'Il y a 6 heures', color: '#f093fb' },
              { icon: '', action: 'Paiement effectué: Dr. Cheikh Ndiaye', time: 'Il y a 1 jour', color: '#f5576c' },
              { icon: '', action: 'Rapport mensuel généré', time: 'Il y a 1 semaine', color: '#4ECDC4' },
            ].map((activity, index) => (
              <div key={index} style={{
                background: 'rgba(255,255,255,0.9)',
                borderRadius: '12px',
                padding: '1rem',
                boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                border: `2px solid ${activity.color}20`,
                transition: 'transform 0.2s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    fontSize: '1.5rem',
                    background: `${activity.color}20`,
                    borderRadius: '50%',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {activity.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', color: '#333', marginBottom: '0.25rem' }}>
                      {activity.action}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#666' }}>
                      {activity.time}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;