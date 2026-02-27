import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus } from 'lucide-react';
import StatsCards from '../components/dashboard/StatsCards';
import ConsultorStats from '../components/dashboard/ConsultorStats';
import AuditCharts from '../components/dashboard/AuditCharts';
import AuditList from '../components/dashboard/AuditList';
import AuditForm from '../components/dashboard/AuditForm';
import { Card, CardContent, CardHeader, CardTitle } from '../components/dashboard/Card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/dashboard/Tabs';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

interface Audit {
  id: string;
  nome_negocio: string;
  nome_candidato: string | null;
  codigo_aluno: string | null;
  consultor: string;
  curso: string | null;
  bitrix_deal_id: string | null;
  bitrix_deal_link: string | null;
  link_conversa: string | null;
  data_mudanca_etapa: string | null;
  data_importacao: string;
  resultado_avaliacao: string;
  motivo_inconsistencia: string | null;
  observacoes: string | null;
  auditor: string | null;
  data_auditoria: string | null;
}

export default function DashboardAuditoria() {
  const { profile } = useAuth();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Audit | null>(null);

  useEffect(() => {
    loadAudits();
  }, []);

  useIntervalWhenVisible(loadAudits, 5000);

  const loadAudits = async () => {
    try {
      const { data, error } = await supabase
        .from('audits')
        .select('*')
        .order('data_importacao', { ascending: false, nullsFirst: false });

      if (error) throw error;
      setAudits(data || []);
    } catch (error) {
      console.error('Erro ao carregar auditorias:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const recentInconsistencies = audits
    .filter(a => a.resultado_avaliacao === 'INCONSISTÊNCIA')
    .slice(0, 10);

  const handleSaveForm = async () => {
    setShowForm(false);
    setEditingRecord(null);
    await loadAudits();
  };

  const handleEdit = (record: Audit) => {
    setEditingRecord(record);
    setShowForm(true);
  };

  const handleView = (record: Audit) => {
    console.log('Ver detalhes:', record);
  };

  return (
    <div className="min-h-screen relative">
      <div className="w-full px-3 py-3 relative z-10">

        <div className="mb-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent uppercase tracking-tight">
                Dashboard de Auditoria
              </h1>
              <p className="text-cyan-300/70 mt-0.5 text-xs font-medium">
                Acompanhamento em tempo real
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setEditingRecord(null);
                  setShowForm(true);
                }}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 flex items-center gap-1.5 font-medium shadow-[0_0_15px_rgba(6,182,212,0.3)] text-xs h-8 px-3 rounded text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Auditoria
              </button>
            </div>
          </div>
        </div>

        {showForm && (
          <div className="mb-3">
            <AuditForm
              record={editingRecord}
              onSave={handleSaveForm}
              onCancel={() => {
                setShowForm(false);
                setEditingRecord(null);
              }}
              isEditing={!!editingRecord}
            />
          </div>
        )}

        <div className="mb-3">
          <StatsCards audits={audits} />
        </div>

        <div className="mb-3">
          <AuditCharts audits={audits} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-3">
          <div className="lg:col-span-1">
            <ConsultorStats audits={audits} />
          </div>

          <div className="lg:col-span-2">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
              <CardHeader>
                <CardTitle className="text-red-400 flex items-center gap-2 text-base">
                  Inconsistências Recentes
                </CardTitle>
              </CardHeader>

              <CardContent>
                {recentInconsistencies.length === 0 ? (
                  <p className="text-center text-cyan-300/70 py-8 text-sm">
                    Nenhuma inconsistência registrada
                  </p>
                ) : (
                  <AuditList
                    audits={recentInconsistencies}
                    onEdit={handleEdit}
                    onView={handleView}
                    showActions={true}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="todas" className="w-full">
          <TabsList className="mb-2 h-9">
            <TabsTrigger value="todas">
              Todas as Auditorias
            </TabsTrigger>
            <TabsTrigger value="inconsistencias">
              Inconsistências
            </TabsTrigger>
            <TabsTrigger value="pendentes">
              Pendentes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="todas">
            {isLoading ? (
              <Card className="p-8">
                <p className="text-center text-slate-500">
                  Carregando...
                </p>
              </Card>
            ) : (
              <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
                <CardContent className="p-0">
                  <AuditList
                    audits={audits}
                    onEdit={handleEdit}
                    onView={handleView}
                    showActions={true}
                  />
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="inconsistencias">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
              <CardContent className="p-0">
                <AuditList
                  audits={audits.filter(
                    a => a.resultado_avaliacao === 'INCONSISTÊNCIA'
                  )}
                  onEdit={handleEdit}
                  onView={handleView}
                  showActions={true}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pendentes">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
              <CardContent className="p-0">
                <AuditList
                  audits={audits.filter(
                    a => a.resultado_avaliacao === 'PENDENTE'
                  )}
                  onEdit={handleEdit}
                  onView={handleView}
                  showActions={true}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

      </div>
    </div>
  );
}
