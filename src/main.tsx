import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

rootElement.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui;"><div style="text-align: center;"><div style="margin-bottom: 1rem;">Carregando Sistema HAG...</div><div style="width: 48px; height: 48px; border: 4px solid #e5e7eb; border-top-color: #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto;"></div></div></div><style>@keyframes spin { to { transform: rotate(360deg); }}</style>';

try {
  createRoot(rootElement).render(<App />);
} catch (error) {
  console.error('Failed to render app:', error);
  rootElement.innerHTML = `<div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui; padding: 2rem;"><div style="max-width: 500px; padding: 2rem; background: #fee; border: 2px solid #c00; border-radius: 8px;"><h1 style="color: #c00; margin: 0 0 1rem 0;">Erro ao Carregar</h1><p style="margin: 0; color: #333;">Ocorreu um erro ao carregar o sistema. Por favor, recarregue a página.</p><pre style="margin-top: 1rem; padding: 1rem; background: white; border-radius: 4px; overflow: auto; font-size: 12px;">${error}</pre></div></div>`;
}
