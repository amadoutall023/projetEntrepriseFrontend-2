import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

// Cache simple pour éviter les appels API répétés
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const getCachedData = (key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
};

const setCachedData = (key, data) => {
  cache.set(key, {
    data,
    timestamp: Date.now()
  });
};

// Fonction optimisée pour récupérer toutes les données du dashboard en un seul appel
export const getDashboardData = async () => {
  // Vérifier le cache d'abord
  const cached = getCachedData('dashboard-data');
  if (cached) {
    return cached;
  }

  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/dashboard/kpis', { headers });
    const data = response.data;

    // Préparer toutes les données en une seule réponse
    const stats = {
      totalEmployees: data.activeEmployees || 0,
      totalCompanies: 0, // Non disponible dans la réponse actuelle
      totalPayruns: 0, // Non disponible dans la réponse actuelle
      totalSalary: data.totalSalaryMass || 0,
      monthlyRevenue: 0, // Non disponible dans la réponse actuelle
      activeProjects: 0, // Non disponible dans la réponse actuelle
      pendingPayments: data.remainingAmount || 0,
      employeeSatisfaction: 0 // Non disponible dans la réponse actuelle
    };

    // Préparer les données du graphique des salaires
    let salaryChart = null;
    if (data.monthlyEvolution && data.monthlyEvolution.length > 0) {
      salaryChart = {
        labels: data.monthlyEvolution.map(item => item.month || item.label || ''),
        data: data.monthlyEvolution.map(item => item.amount || item.value || 0)
      };
    } else {
      // Essayer l'ancien endpoint si monthlyEvolution n'est pas disponible
      try {
        const headers = getAuthHeaders();
        const chartResponse = await axios.get('/api/dashboard/salary-chart', { headers });
        salaryChart = chartResponse.data;
      } catch (chartError) {
        console.error('Erreur lors de la récupération du graphique des salaires:', chartError);
        // Fallback to mock data
        salaryChart = {
          labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
          data: [42000000, 42800000, 43500000, 44200000, 44900000, 45200000, 45800000, 46500000, 47200000, 47900000, 48500000, 49200000]
        };
      }
    }

    const result = {
      stats,
      salaryChart,
      // paymentDistribution sera récupéré séparément car c'est un endpoint différent
    };

    // Mettre en cache
    setCachedData('dashboard-data', result);

    return result;
  } catch (error) {
    console.error('Erreur lors de la récupération des données du dashboard:', error);
    // Fallback to mock data
    const fallbackData = {
      stats: {
        totalEmployees: 21,
        totalCompanies: 8,
        totalPayruns: 24,
        totalSalary: 45200000,
        monthlyRevenue: 185000000,
        activeProjects: 15,
        pendingPayments: 8,
        employeeSatisfaction: 4.2
      },
      salaryChart: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
        data: [42000000, 42800000, 43500000, 44200000, 44900000, 45200000, 45800000, 46500000, 47200000, 47900000, 48500000, 49200000]
      }
    };

    // Mettre en cache même les données de fallback
    setCachedData('dashboard-data', fallbackData);

    return fallbackData;
  }
};

// Garder les anciennes fonctions pour compatibilité, mais les faire utiliser la nouvelle
export const getDashboardStats = async () => {
  const data = await getDashboardData();
  return data.stats;
};

export const getSalaryChart = async () => {
  const data = await getDashboardData();
  if (data.salaryChart) {
    return data.salaryChart;
  }

  // Fallback si pas de données dans la réponse principale
  try {
    const headers = getAuthHeaders();
    const chartResponse = await axios.get('/api/dashboard/salary-chart', { headers });
    return chartResponse.data;
  } catch (chartError) {
    console.error('Erreur lors de la récupération du graphique des salaires:', chartError);
    return {
      labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
      data: [42000000, 42800000, 43500000, 44200000, 44900000, 45200000, 45800000, 46500000, 47200000, 47900000, 48500000, 49200000]
    };
  }
};

export const getEmployeeCountChart = async () => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/dashboard/employee-chart', { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du graphique des employés:', error);
    // Fallback to mock data
    return {
      labels: ['Tech Solutions SARL', 'Commerce Plus', 'AgriBusiness Group', 'Finance & Investissement SA', 'Construction Moderne', 'Santé Plus Clinique', 'Education Excellence', 'Transport Rapide Express'],
      data: [5, 3, 3, 2, 2, 2, 2, 2]
    };
  }
};

export const getPaymentDistribution = async () => {
  // Vérifier le cache
  const cached = getCachedData('payment-distribution');
  if (cached) {
    return cached;
  }

  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/dashboard/payment-chart', { headers });
    const data = response.data;

    // Mettre en cache
    setCachedData('payment-distribution', data);

    return data;
  } catch (error) {
    // Log de l'erreur mais ne pas afficher de toast d'erreur pour éviter de spammer l'utilisateur
    console.warn('Endpoint payment-chart non disponible, utilisation des données par défaut');
    // Fallback to mock data
    const fallbackData = {
      labels: ['Espèces', 'Virement', 'Mobile Money'],
      data: [40, 35, 25]
    };

    // Mettre en cache même les données de fallback
    setCachedData('payment-distribution', fallbackData);

    return fallbackData;
  }
};