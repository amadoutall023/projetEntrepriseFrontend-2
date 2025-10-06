import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { login as apiLogin } from '../../api/auth';
import toast from 'react-hot-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { login: authLogin, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  // Rediriger si déjà connecté
  useEffect(() => {
    if (isAuthenticated && user) {
      // Redirection selon le rôle
      if (user.role === 'SUPER_ADMINISTRATEUR') {
        navigate('/companies', { replace: true });
      } else if (user.role === 'ADMINISTRATEUR') {
        navigate('/employees', { replace: true });
      } else if (user.role === 'CAISSIER') {
        navigate('/payments', { replace: true });
      } else {
        navigate('/employees', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setEmailError('');
    setPasswordError('');
    try {
      const data = await apiLogin(email, password);
      authLogin(data);
      toast.success('Connexion réussie');

      // Redirection selon le rôle
      if (data.user.role === 'SUPER_ADMINISTRATEUR') {
        navigate('/companies');
      } else if (data.user.role === 'ADMINISTRATEUR') {
        navigate('/employees');
      } else if (data.user.role === 'CAISSIER') {
        navigate('/payments');
      } else {
        navigate('/employees');
      }
    } catch (error) {
      console.error('Erreur de connexion:', error);
      let errorMessage = 'Erreur de connexion';

      if (error.response?.status === 401) {
        errorMessage = 'Email ou mot de passe incorrect';
        setEmailError('Email incorrect');
        setPasswordError('Mot de passe incorrect');
      } else if (error.response?.status === 403) {
        errorMessage = 'Accès refusé - compte désactivé';
        setEmailError('Compte désactivé');
      } else if (error.response?.status === 400) {
        errorMessage = 'Données invalides - vérifiez vos informations';
        setEmailError('Format d\'email invalide');
      } else if (error.response?.status === 429) {
        errorMessage = 'Trop de tentatives - veuillez réessayer plus tard';
        setEmailError('Trop de tentatives');
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
        setEmailError(errorMessage);
      } else if (!navigator.onLine) {
        errorMessage = 'Pas de connexion internet';
        setEmailError('Pas de connexion internet');
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Afficher un indicateur de redirection si déjà connecté
  if (isAuthenticated) {
    return (
      <div className="auth-container">
        <div className="auth-card fade-in">
          <h1 className="auth-title">Redirection en cours...</h1>
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner" style={{
              width: '40px',
              height: '40px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }}></div>
            <p>Vous êtes déjà connecté. Redirection vers votre tableau de bord...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card fade-in">
        <h1 className="auth-title">Connexion</h1>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Adresse email
            </label>
            <input
              id="email"
              type="email"
              className={`form-input ${emailError ? 'error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
            />
            {emailError && (
              <div className="form-error" style={{ color: '#f44336', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {emailError}
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              className={`form-input ${passwordError ? 'error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="password"
              required
            />
            {passwordError && (
              <div className="form-error" style={{ color: '#f44336', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {passwordError}
              </div>
            )}
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Pas encore de compte ?
          </p>
          <Link to="/register" className="btn btn-secondary">
            Créer un compte
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;