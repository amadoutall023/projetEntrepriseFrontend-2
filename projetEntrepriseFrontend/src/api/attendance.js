import axios from 'axios';
import { getAuthHeaders } from '../utils/auth';

export const getAttendance = async (date) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/attendances?date=${date}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du pointage:', error);
    throw error;
  }
};

export const markAttendance = async (employeeId, date, attendanceData) => {
  try {
    const headers = getAuthHeaders();
    const data = {
      employeeId,
      date,
      ...attendanceData
    };
    const response = await axios.post('/api/attendances', data, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du marquage du pointage:', error);
    throw error;
  }
};

export const getEmployeeAttendance = async (employeeId, startDate, endDate) => {
  try {
    const headers = getAuthHeaders();
    const response = await axios.get(`/api/attendance/employee/${employeeId}?start=${startDate}&end=${endDate}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du pointage employé:', error);
    throw error;
  }
};