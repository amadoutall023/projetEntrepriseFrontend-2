import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

export const getEmployees = async (params = {}) => {
  try {
    const headers = getAuthHeaders();
    // Si companyId est fourni, l'ajouter aux paramètres de requête
    const queryParams = { ...params };
    if (params.companyId) {
      queryParams.companyId = params.companyId;
    }
    const response = await axios.get('/api/employees', { headers, params: queryParams });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des employés:', error);
    throw error;
  }
};

export const getEmployee = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/employees/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'employé:', error);
    throw error;
  }
};

export const createEmployee = async (employeeData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.post('/api/employees', employeeData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création de l\'employé:', error);
    throw error;
  }
};

export const updateEmployee = async (id, employeeData) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.put(`/api/employees/${id}`, employeeData, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'employé:', error);
    throw error;
  }
};

export const deleteEmployee = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.delete(`/api/employees/${id}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'employé:', error);
    throw error;
  }
};

export const toggleEmployeeStatus = async (id) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.patch(`/api/employees/${id}/toggle-status`, {}, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du changement de statut de l\'employé:', error);
    throw error;
  }
};