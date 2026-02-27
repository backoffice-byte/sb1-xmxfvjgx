import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ProductProvider } from './contexts/ProductContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Dashboard } from './pages/Dashboard';
import { Colaboradores } from './pages/Colaboradores';
import { ColaboradorPerfil } from './pages/ColaboradorPerfil';
import { Feedbacks } from './pages/Feedbacks';
import { Mentorias } from './pages/Mentorias';
import { Treinamentos } from './pages/Treinamentos';
import { Integracao } from './pages/Integracao';
import { Ocorrencias } from './pages/Ocorrencias';
import { Calendario } from './pages/Calendario';
import { Notificacoes } from './pages/Notificacoes';
import { Configuracoes } from './pages/Configuracoes';
import { Unauthorized } from './pages/Unauthorized';
import { Auditoria } from './pages/Auditoria';
import { Solicitacoes } from './pages/Solicitacoes';
import { GestaoUsuarios } from './pages/GestaoUsuarios';
import { Metas } from './pages/Metas';
import Arquivos from './pages/Arquivos';
import Producao from './pages/Producao';
import { KPI } from './pages/KPI';
import { DashboardQualidade } from './pages/DashboardQualidade';
import DadosBitrix from './pages/DadosBitrix';
import DashboardAuditoria from './pages/DashboardAuditoria';
import BitrixImport from './pages/BitrixImport';
import Vendas from './pages/Vendas';
import Monitoria from './pages/Monitoria';
import Supervisao from './pages/Supervisao';
import { Justificadas } from './pages/Justificadas';
import { GenteECultura } from './pages/GenteECultura';
import { LineIA } from './pages/LineIA';
import LeadsCriados from './pages/LeadsCriados';
import LineIAHistorico from './pages/LineIAHistorico';
import LineIABloqueados from './pages/LineIABloqueados';
import LineIADashboard from './pages/LineIADashboard';
import { Indicadores } from './pages/Indicadores';
import { IndicadoresMetricas } from './pages/IndicadoresMetricas';
import { IndicadoresAreas } from './pages/IndicadoresAreas';
import { IndicadoresPlanos } from './pages/IndicadoresPlanos';
import { IndicadoresAuditorias } from './pages/IndicadoresAuditorias';
import { IndicadoresColaboradores } from './pages/IndicadoresColaboradores';

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/signup"
        element={user ? <Navigate to="/" replace /> : <Signup />}
      />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/colaboradores"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Colaboradores />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/colaboradores/:id"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <ColaboradorPerfil />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/gente-e-cultura"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <GenteECultura />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/feedbacks"
        element={
          <ProtectedRoute>
            <Layout>
              <Feedbacks />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/treinamentos"
        element={
          <ProtectedRoute>
            <Layout>
              <Treinamentos />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/mentorias"
        element={
          <ProtectedRoute>
            <Layout>
              <Mentorias />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/ocorrencias"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade']}>
            <Layout>
              <Ocorrencias />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/producao"
        element={
          <ProtectedRoute>
            <Layout>
              <Producao />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/vendas"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Vendas />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/monitoria"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade']}>
            <Layout>
              <Monitoria />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/integracao"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Integracao />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/calendario"
        element={
          <ProtectedRoute>
            <Layout>
              <Calendario />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auditoria"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Auditoria />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auditoria/dashboard"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <DashboardAuditoria />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auditoria/historico"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <BitrixImport />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auditoria/supervisao"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Supervisao />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/auditoria/justificadas"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade']}>
            <Layout>
              <Justificadas />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/solicitacoes"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Solicitacoes />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/arquivos"
        element={
          <ProtectedRoute>
            <Layout>
              <Arquivos />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/notificacoes"
        element={
          <ProtectedRoute>
            <Layout>
              <Notificacoes />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/configuracoes"
        element={
          <ProtectedRoute allowedRoles={['administrador']}>
            <Layout>
              <Configuracoes />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/metas"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Metas />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/gestao-usuarios"
        element={
          <ProtectedRoute allowedRoles={['administrador']}>
            <Layout>
              <GestaoUsuarios />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/kpi"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade']}>
            <Layout>
              <KPI />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard-qualidade"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade']}>
            <Layout>
              <DashboardQualidade />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dados-bitrix"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <DadosBitrix />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/line-ia"
        element={
          <ProtectedRoute>
            <Layout>
              <LineIA />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/line-ia/leads-criados"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade', 'avaliador']}>
            <Layout>
              <LeadsCriados />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/line-ia/historico"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade', 'avaliador']}>
            <Layout>
              <LineIAHistorico />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/line-ia/bloqueados"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade', 'avaliador']}>
            <Layout>
              <LineIABloqueados />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/line-ia/dashboard"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador', 'qualidade', 'avaliador']}>
            <Layout>
              <LineIADashboard />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <Indicadores />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores/metricas"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <IndicadoresMetricas />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores/areas"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <IndicadoresAreas />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores/planos"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <IndicadoresPlanos />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores/auditorias"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <IndicadoresAuditorias />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/indicadores/colaboradores"
        element={
          <ProtectedRoute allowedRoles={['supervisor', 'administrador']}>
            <Layout>
              <IndicadoresColaboradores />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter basename="/">
      <ThemeProvider>
        <AuthProvider>
          <ProductProvider>
            <AppRoutes />
          </ProductProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

// Add global error boundary
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
  });
  window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
  });
}

export default App;
