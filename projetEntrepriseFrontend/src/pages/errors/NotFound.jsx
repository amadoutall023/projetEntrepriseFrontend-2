const NotFound = () => {
  return (
    <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
      <h1 style={{ fontSize: '4rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>404</h1>
      <h2 style={{ marginBottom: '2rem' }}>Page non trouvée</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <a href="/" className="btn btn-primary">
        Retour à l'accueil
      </a>
    </div>
  );
};

export default NotFound;