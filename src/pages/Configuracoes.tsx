import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Bell, Database, Shield } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { PermissionsManager } from '../components/PermissionsManager';
import { ImportDadosExemplo } from '../components/ImportDadosExemplo';

export function Configuracoes() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [editingField, setEditingField] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState('EduManage Sistema de Gestão');
  const [timezone, setTimezone] = useState('America/Sao_Paulo (UTC-3)');
  const [language, setLanguage] = useState('Português (Brasil)');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');

  const handleSaveField = (field: string) => {
    setEditingField(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`text-2xl font-bold mb-2 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>Configurações</h1>
        <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Gerencie as configurações do sistema</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-green-500/20' : 'bg-green-50'
            }`}>
              <Bell className={`w-6 h-6 ${
                theme === 'dark' ? 'text-green-400' : 'text-green-600'
              }`} />
            </div>
            <div>
              <h3 className={`font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Notificações</h3>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Configure alertas e emails</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/notificacoes')}
            className={`w-full px-4 py-2 text-sm sm:py-2.5 rounded-lg transition-colors font-medium ${
              theme === 'dark'
                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                : 'bg-green-50 text-green-700 hover:bg-green-100'
            }`}
          >
            Configurar Notificações
          </button>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-orange-500/20' : 'bg-orange-50'
            }`}>
              <Database className={`w-6 h-6 ${
                theme === 'dark' ? 'text-orange-400' : 'text-orange-600'
              }`} />
            </div>
            <div>
              <h3 className={`font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Integrações</h3>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Conecte sistemas externos</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/integracao')}
            className={`w-full px-4 py-2 rounded-lg transition-colors font-medium ${
              theme === 'dark'
                ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'
                : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
            }`}
          >
            Ver Integrações
          </button>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-cyan-500/20' : 'bg-cyan-50'
            }`}>
              <Database className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
              }`} />
            </div>
            <div>
              <h3 className={`font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Dados de Exemplo</h3>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Popular sistema com dados de teste</p>
            </div>
          </div>
          <ImportDadosExemplo />
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-red-500/20' : 'bg-red-50'
            }`}>
              <Shield className={`w-6 h-6 ${
                theme === 'dark' ? 'text-red-400' : 'text-red-600'
              }`} />
            </div>
            <div>
              <h3 className={`font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Segurança</h3>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Políticas e auditoria</p>
            </div>
          </div>
          <button
            className={`w-full px-4 py-2 rounded-lg transition-colors font-medium ${
              theme === 'dark'
                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                : 'bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            Configurações de Segurança
          </button>
        </div>
      </div>

      <PermissionsManager />

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex items-center gap-3 mb-4">
          <Settings className={`w-6 h-6 ${
            theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
          }`} />
          <h3 className={`font-semibold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Configurações Gerais</h3>
        </div>

        <div className="space-y-4">
          <div className={`flex items-center justify-between py-3 border-b ${
            theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}>
            <div className="flex-1">
              <p className={`font-medium ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Nome da Empresa</p>
              {editingField === 'companyName' ? (
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className={`mt-1 px-3 py-1 rounded border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border-gray-300'
                  }`}
                  autoFocus
                />
              ) : (
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>{companyName}</p>
              )}
            </div>
            {editingField === 'companyName' ? (
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveField('companyName')}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-cyan-400 hover:text-cyan-300'
                      : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  Salvar
                </button>
                <button
                  onClick={() => setEditingField(null)}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-gray-400 hover:text-gray-300'
                      : 'text-gray-600 hover:text-gray-700'
                  }`}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingField('companyName')}
                className={`text-sm font-medium ${
                  theme === 'dark'
                    ? 'text-cyan-400 hover:text-cyan-300'
                    : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                Editar
              </button>
            )}
          </div>

          <div className={`flex items-center justify-between py-3 border-b ${
            theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}>
            <div className="flex-1">
              <p className={`font-medium ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Fuso Horário</p>
              {editingField === 'timezone' ? (
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className={`mt-1 px-3 py-1 rounded border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border-gray-300'
                  }`}
                  autoFocus
                >
                  <option value="America/Sao_Paulo (UTC-3)">America/Sao_Paulo (UTC-3)</option>
                  <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
                  <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
                </select>
              ) : (
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>{timezone}</p>
              )}
            </div>
            {editingField === 'timezone' ? (
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveField('timezone')}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-cyan-400 hover:text-cyan-300'
                      : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  Salvar
                </button>
                <button
                  onClick={() => setEditingField(null)}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-gray-400 hover:text-gray-300'
                      : 'text-gray-600 hover:text-gray-700'
                  }`}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingField('timezone')}
                className={`text-sm font-medium ${
                  theme === 'dark'
                    ? 'text-cyan-400 hover:text-cyan-300'
                    : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                Editar
              </button>
            )}
          </div>

          <div className={`flex items-center justify-between py-3 border-b ${
            theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}>
            <div className="flex-1">
              <p className={`font-medium ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Idioma</p>
              {editingField === 'language' ? (
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className={`mt-1 px-3 py-1 rounded border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border-gray-300'
                  }`}
                  autoFocus
                >
                  <option value="Português (Brasil)">Português (Brasil)</option>
                  <option value="English (US)">English (US)</option>
                  <option value="Español">Español</option>
                </select>
              ) : (
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>{language}</p>
              )}
            </div>
            {editingField === 'language' ? (
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveField('language')}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-cyan-400 hover:text-cyan-300'
                      : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  Salvar
                </button>
                <button
                  onClick={() => setEditingField(null)}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-gray-400 hover:text-gray-300'
                      : 'text-gray-600 hover:text-gray-700'
                  }`}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingField('language')}
                className={`text-sm font-medium ${
                  theme === 'dark'
                    ? 'text-cyan-400 hover:text-cyan-300'
                    : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                Editar
              </button>
            )}
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex-1">
              <p className={`font-medium ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Formato de Data</p>
              {editingField === 'dateFormat' ? (
                <select
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  className={`mt-1 px-3 py-1 rounded border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border-gray-300'
                  }`}
                  autoFocus
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              ) : (
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>{dateFormat}</p>
              )}
            </div>
            {editingField === 'dateFormat' ? (
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveField('dateFormat')}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-cyan-400 hover:text-cyan-300'
                      : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  Salvar
                </button>
                <button
                  onClick={() => setEditingField(null)}
                  className={`text-sm font-medium ${
                    theme === 'dark'
                      ? 'text-gray-400 hover:text-gray-300'
                      : 'text-gray-600 hover:text-gray-700'
                  }`}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingField('dateFormat')}
                className={`text-sm font-medium ${
                  theme === 'dark'
                    ? 'text-cyan-400 hover:text-cyan-300'
                    : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                Editar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
