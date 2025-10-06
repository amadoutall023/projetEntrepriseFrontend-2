import { useState, useEffect } from 'react';
import axios from 'axios';
import useAuth from './useAuth';
import toast from 'react-hot-toast';

const useApi = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Intercepteur pour ajouter le token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Intercepteur pour gérer les erreurs
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expiré, déconnexion
          // useAuth().logout();
          toast.error('Session expirée');
        } else if (error.response?.status === 403) {
          toast.error('Accès refusé');
        } else {
          toast.error('Erreur serveur');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [token]);

  const apiCall = async (method, url, data = null) => {
    setLoading(true);
    try {
      const response = await axios({ method, url, data });
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { apiCall, loading };
};

export default useApi;