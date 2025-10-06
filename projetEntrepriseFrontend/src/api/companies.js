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

const clearCache = (key) => {
  cache.delete(key);
};

export const getCompanies = async () => {
  // Vérifier le cache
  const cached = getCachedData('companies');
  if (cached) {
    return cached;
  }

  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/companies', { headers });
    const data = response.data;

    // Mettre en cache
    setCachedData('companies', data);

    return data;
  } catch (error) {
    console.error('Erreur lors de la récupération des entreprises:', error);
    throw error;
  }
};

export const getCompany = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/companies/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'entreprise:', error);
    throw error;
  }
};

export const createCompany = async (companyData) => {
  try {
    const headers = getAuthHeaders();

    // Si c'est un FormData (avec fichier), ne pas définir Content-Type pour laisser axios le gérer
    const config = { headers };
    if (companyData instanceof FormData) {
      // Axios gère automatiquement le Content-Type pour FormData
    } else {
      config.headers['Content-Type'] = 'application/json';
    }

    const response = await axios.post('/api/companies', companyData, config);

    // Invalider le cache après création
    clearCache('companies');

    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création de l\'entreprise:', error);
    throw error;
  }
};

export const updateCompany = async (id, companyData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.put(`/api/companies/${id}`, companyData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'entreprise:', error);
    throw error;
  }
};

export const deleteCompany = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.delete(`/api/companies/${id}`, { headers });

    // Invalider le cache après suppression
    clearCache('companies');

    return response.data;
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'entreprise:', error);
    throw error;
  }
};

export const uploadCompanyLogo = async (id, logoFile) => {
  try {
    const formData = new FormData();
    formData.append('logo', logoFile);

    const headers = getAuthHeaders();
    const response = await axios.post(`/api/companies/${id}/logo`, formData, {
      headers: {
        ...headers,
        // Ne pas définir Content-Type pour FormData
      }
    });

    // Invalider le cache après mise à jour
    clearCache('companies');

    return response.data;
  } catch (error) {
    console.error('Erreur lors du téléchargement du logo:', error);
    throw error;
  }
};