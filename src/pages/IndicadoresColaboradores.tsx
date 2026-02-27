import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { Users, Award, TrendingUp, Target, Star, FileText, Printer } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { CollaboratorProfile } from '../components/indicadores/CollaboratorProfile';

export function IndicadoresColaboradores() {
  const { theme } = useTheme();
  const [collaborators, setCollaborators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [selectedCollaboratorId, setSelectedCollaboratorId] = useState<string | null>(null);

  useEffect(() => {
    loadCollaborators();
  }, []);

  const loadCollaborators = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('v_collaborators')
        .select('*')
        .eq('status', 'ativo')
        .order('current_quality_score', { ascending: false })
        .limit(10);

      if (error) throw error;
      setCollaborators(data || []);
    } catch (error) {
      console.error('Erro ao carregar colaboradores:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewProfile = (collaboratorId: string) => {
    setSelectedCollaboratorId(collaboratorId);
    setIsProfileOpen(true);
  };

  const topPerformers = [
    {
      name: 'Ana Silva',
      position: 1,
      score: 95.8,
      department: 'Vendas',
      metrics: {
        conversao: 32,
        qualidade: 9.5,
        produtividade: 98,
        satisfacao: 4.9
      }
    },
    {
      name: 'Carlos Santos',
      position: 2,
      score: 93.2,
      department: 'Atendimento',
      metrics: {
        conversao: 28,
        qualidade: 9.2,
        produtividade: 95,
        satisfacao: 4.8
      }
    },
    {
      name: 'Maria Oliveira',
      position: 3,
      score: 91.5,
      department: 'Qualidade',
      metrics: {
        conversao: 30,
        qualidade: 9.4,
        produtividade: 92,
        satisfacao: 4.7
      }
    },
    {
      name: 'João Costa',
      position: 4,
      score: 89.7,
      department: 'Vendas',
      metrics: {
        conversao: 26,
        qualidade: 9.0,
        produtividade: 94,
        satisfacao: 4.6
      }
    },
    {
      name: 'Paula Lima',
      position: 5,
      score: 88.3,
      department: 'Operações',
      metrics: {
        conversao: 25,
        qualidade: 8.9,
        produtividade: 91,
        satisfacao: 4.5
      }
    }
  ];

  const departmentStats = [
    { name: 'Vendas', total: 45, avgScore: 87.5, topPerformers: 12 },
    { name: 'Atendimento', total: 78, avgScore: 85.2, topPerformers: 8 },
    { name: 'Qualidade', total: 12, avgScore: 92.1, topPerformers: 5 },
    { name: 'Operações', total: 32, avgScore: 84.8, topPerformers: 6 }
  ];

  const performanceDistribution = [
    { range: '90-100', count: 23, percentage: 14 },
    { range: '80-89', count: 54, percentage: 32 },
    { range: '70-79', count: 61, percentage: 37 },
    { range: '60-69', count: 22, percentage: 13 },
    { range: '0-59', count: 7, percentage: 4 }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`text-2xl font-bold ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          Colaboradores
        </h1>
        <p className={`mt-1 text-sm ${
          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
        }`}>
          Performance individual e rankings dos colaboradores
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`rounded-lg p-6 border ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <Users className={`w-8 h-8 mb-3 ${
            theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
          }`} />
          <div className={`text-3xl font-bold mb-1 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            167
          </div>
          <div className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Total Ativos
          </div>
        </div>

        <div className={`rounded-lg p-6 border ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <Award className={`w-8 h-8 mb-3 ${
            theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
          }`} />
          <div className={`text-3xl font-bold mb-1 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            31
          </div>
          <div className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Top Performers
          </div>
        </div>

        <div className={`rounded-lg p-6 border ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <TrendingUp className={`w-8 h-8 mb-3 ${
            theme === 'dark' ? 'text-green-400' : 'text-green-600'
          }`} />
          <div className={`text-3xl font-bold mb-1 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            86.4
          </div>
          <div className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Score Médio
          </div>
        </div>

        <div className={`rounded-lg p-6 border ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <Target className={`w-8 h-8 mb-3 ${
            theme === 'dark' ? 'text-purple-400' : 'text-purple-600'
          }`} />
          <div className={`text-3xl font-bold mb-1 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            82%
          </div>
          <div className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Atingindo Metas
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-lg p-6 border ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-6">
            <Star className={`w-5 h-5 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <h2 className={`text-lg font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Top 5 Performers
            </h2>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mx-auto" />
              </div>
            ) : collaborators.length === 0 ? (
              <div className="text-center py-8">
                <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                  Nenhum colaborador encontrado
                </p>
              </div>
            ) : (
              collaborators.slice(0, 5).map((collab, index) => (
                <div
                  key={collab.id}
                  className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                        index === 0
                          ? 'bg-yellow-500 text-white'
                          : index === 1
                          ? 'bg-gray-400 text-white'
                          : index === 2
                          ? 'bg-orange-500 text-white'
                          : theme === 'dark'
                          ? 'bg-gray-600 text-gray-300'
                          : 'bg-gray-300 text-gray-700'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className={`font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {collab.full_name || 'Nome não disponível'}
                        </div>
                        <div className={`text-xs ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {collab.department || 'Departamento não informado'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`text-2xl font-bold ${
                        theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                      }`}>
                        {collab.current_quality_score || 0}
                      </div>
                      <button
                        onClick={() => handleViewProfile(collab.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-gray-600 text-cyan-400'
                            : 'hover:bg-white text-cyan-600'
                        }`}
                        title="Ver Ficha"
                      >
                        <FileText className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <div className="text-center">
                      <div className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {collab.conversion_rate ? `${collab.conversion_rate}%` : 'N/A'}
                      </div>
                      <div className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                        Conversão
                      </div>
                    </div>
                    <div className="text-center">
                      <div className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {collab.current_quality_score || 'N/A'}
                      </div>
                      <div className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                        Qualidade
                      </div>
                    </div>
                    <div className="text-center">
                      <div className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {collab.total_enrollments || 0}
                      </div>
                      <div className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                        Matrículas
                      </div>
                    </div>
                    <div className="text-center">
                      <div className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {collab.average_service_time ? `${collab.average_service_time}m` : 'N/A'}
                      </div>
                      <div className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                        Tempo Médio
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className={`rounded-lg p-6 border ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Por Departamento
            </h3>
            <div className="space-y-3">
              {departmentStats.map((dept) => (
                <div
                  key={dept.name}
                  className={`p-3 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {dept.name}
                    </span>
                    <span className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {dept.total} colaboradores
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Score: {dept.avgScore}
                    </span>
                    <span className={theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}>
                      {dept.topPerformers} Top
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-lg p-6 border ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Distribuição de Performance
            </h3>
            <div className="space-y-3">
              {performanceDistribution.map((range) => (
                <div key={range.range}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {range.range}
                    </span>
                    <span className={`text-sm font-semibold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      {range.count} ({range.percentage}%)
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                  }`}>
                    <div
                      className={`h-full rounded-full ${
                        theme === 'dark'
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                          : 'bg-blue-500'
                      }`}
                      style={{ width: `${range.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Collaborator Profile Modal */}
      {selectedCollaboratorId && (
        <CollaboratorProfile
          collaboratorId={selectedCollaboratorId}
          isOpen={isProfileOpen}
          onClose={() => {
            setIsProfileOpen(false);
            setSelectedCollaboratorId(null);
          }}
        />
      )}
    </div>
  );
}
