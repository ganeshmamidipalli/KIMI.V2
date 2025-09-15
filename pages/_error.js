// Custom error page to avoid "missing required error components" during dev
function ErrorPage({ statusCode }) {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', gap: 8, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial'
    }}>
      <h1 style={{ margin: 0 }}>Something went wrong</h1>
      <p style={{ color: '#6b7280' }}>
        {statusCode ? `Server error ${statusCode}` : 'An error occurred on client'}
      </p>
    </div>
  );
}

ErrorPage.getInitialProps = ({ res, err }) => {
  const statusCode = res ? res.statusCode : err ? err.statusCode : 404;
  return { statusCode };
};

export default ErrorPage;

