import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CertificateDesigner } from './modules/certificates/pages/CertificateDesigner';
import { CertificateSender } from './modules/certificates/pages/CertificateSender';

const queryClient = new QueryClient();

type Page = 'designer' | 'sender';

function App() {
  const [page, setPage] = useState<Page>('designer');

  return (
    <div>
      <nav style={{
        display: 'flex', gap: 8, padding: '10px 24px',
        borderBottom: '0.5px solid var(--color-border-tertiary)',
        background: 'var(--color-background-primary)'
      }}>
        <button
          onClick={() => setPage('designer')}
          style={{
            padding: '6px 14px', borderRadius: 8, border: '0.5px solid',
            cursor: 'pointer', fontSize: 14,
            borderColor: page === 'designer' ? 'var(--color-border-primary)' : 'var(--color-border-tertiary)',
            background: page === 'designer' ? 'var(--color-background-secondary)' : 'transparent',
            color: 'var(--color-text-primary)'
          }}
        >
          Diseñador
        </button>
        <button
          onClick={() => setPage('sender')}
          style={{
            padding: '6px 14px', borderRadius: 8, border: '0.5px solid',
            cursor: 'pointer', fontSize: 14,
            borderColor: page === 'sender' ? 'var(--color-border-primary)' : 'var(--color-border-tertiary)',
            background: page === 'sender' ? 'var(--color-background-secondary)' : 'transparent',
            color: 'var(--color-text-primary)'
          }}
        >
          Envío de Certificados
        </button>
      </nav>

      {page === 'designer' ? <CertificateDesigner /> : <CertificateSender />}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);