const Forbidden = () => {
  return (
    <div className="fade-in" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
      <h1 style={{ fontSize: '4rem', color: 'var(--error-color)', marginBottom: '1rem' }}>403</h1>
      <h2 style={{ marginBottom: '2rem' }}>Accès refusé</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Vous n'avez pas les permissions nécessaires pour accéder à cette page.
      </p>
      <a href="/" className="btn btn-primary">
        Retour à l'accueil
      </a>
    </div>
  );
};

export default Forbidden;