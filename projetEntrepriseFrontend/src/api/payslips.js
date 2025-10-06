import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

export const getPayslips = async () => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/payslips', { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des bulletins de paie:', error);
    throw error;
  }
};

export const getPayslip = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/payslips/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du bulletin de paie:', error);
    throw error;
  }
};

export const updatePayslip = async (id, payslipData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.put(`/api/payslips/${id}`, payslipData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour du bulletin de paie:', error);
    throw error;
  }
};

export const downloadPayslipPDF = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/payslips/${id}/pdf`, {
      headers,
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du téléchargement du PDF:', error);
    throw error;
  }
};