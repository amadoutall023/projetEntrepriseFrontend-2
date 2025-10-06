import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

export const getPayruns = async () => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/payruns', { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des cycles de paie:', error);
    throw error;
  }
};

export const getPayrun = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/payruns/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du cycle de paie:', error);
    throw error;
  }
};

export const createPayrun = async (payrunData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.post('/api/payruns', payrunData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création du cycle de paie:', error);
    throw error;
  }
};

export const updatePayrun = async (id, payrunData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.put(`/api/payruns/${id}`, payrunData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour du cycle de paie:', error);
    throw error;
  }
};

export const deletePayrun = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.delete(`/api/payruns/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la suppression du cycle de paie:', error);
    throw error;
  }
};

export const generatePayslips = async (payrunId) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.post(`/api/payruns/${payrunId}/generate-payslips`, {}, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la génération des bulletins:', error);
    throw error;
  }
};