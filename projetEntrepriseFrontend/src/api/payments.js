import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

export const getPayments = async (params = {}) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/payments', { headers, params });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des paiements:', error);
    throw error;
  }
};

export const getPayment = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/payments/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du paiement:', error);
    throw error;
  }
};

export const createPayment = async (paymentData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.post('/api/payments', paymentData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création du paiement:', error);
    throw error;
  }
};

export const downloadPaymentReceipt = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/payments/${id}/receipt-pdf`, {
      headers,
      responseType: 'blob',
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du téléchargement du reçu:', error);
    throw error;
  }
};

export const downloadPaymentsPDF = async () => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get('/api/payments/list-pdf', {
      headers,
      responseType: 'blob',
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du téléchargement de la liste des paiements:', error);
    throw error;
  }
};