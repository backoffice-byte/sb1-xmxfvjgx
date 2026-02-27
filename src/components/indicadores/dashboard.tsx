import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  BarChart3, 
  Target, 
  AlertTriangle, 
  TrendingUp, 
  FileText, 
  Bell,
  Plus,
  RefreshCw,
  Activity,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatCard from "@/components/dashboard/StatCard";
import DepartmentCard from "@/components/dashboard/DepartmentCard";
import MetricCard from "@/components/dashboard/MetricCard";
import AlertItem from "@/components/dashboard/AlertItem";
import ActionPlanCard from "@/components/dashboard/ActionPlanCard";
import StatusOverviewChart from "@/components/charts/StatusOverviewChart";
import MetricValueForm from "@/components/forms/MetricValueForm";
import { toast } from "sonner";

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedMetric, setSelectedMetric] = useState(null);
  const [isMetricFormOpen, setIsMetricFormOpen] = useState(false);

  // Queries
  const { data: metrics, isLoading: loadingMetrics } = useQuery({
    queryKey: ["metrics"],
    queryFn: () => base44.entities.metric.list({ limit: 100 })
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: () => base44.entities.department.list()
  });

  const { data: alerts, isLoading: loadingAlerts } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => base44.entities.alert.list({ 
      filter: { status: "active" },
      limit: 5 
    })
  });

  const { data: actionPlans, isLoading: loadingPlans } = useQuery({
    queryKey: ["action-plans"],
    queryFn: () => base44.entities.action_plan.list({ 
      filter: { status: "in_progress" },
      limit: 3 
    })
  });

  // Mutations
  const saveMetricValue = useMutation({
    mutationFn: (data) => base44.entities.metric_history.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["metrics"]);
      queryClient.invalidateQueries(["metric-history"]);
      toast.success("Valor registrado com sucesso!");
      setIsMetricFormOpen(false);
    },
    onError: () => toast.error("Erro ao registrar valor.")
  });

  const stats = {
    totalMetrics: metrics?.length || 0,
    activeAlerts: alerts?.length || 0,
    pendingPlans: actionPlans?.length || 0,
    avgPerformance: 85 // Mock value
  };

  if (loadingMetrics || loadingDepts) {
    return (
      <div className="flex items-center justify-center h-full">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Painel de Controle</h1>
          <p className="text-slate-500">Visão geral da governança e indicadores operacionais</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => queryClient.invalidateQueries()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => navigate("/metrics")}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Métrica
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total de Métricas" 
          value={stats.totalMetrics} 
          icon={BarChart3}
          trend="+2 este mês"
          color="blue"
        />
        <StatCard 
          title="Alertas Ativos" 
          value={stats.activeAlerts} 
          icon={AlertTriangle}
          trend="Atenção necessária"
          color="amber"
        />
        <StatCard 
          title="Planos em Aberto" 
          value={stats.pendingPlans} 
          icon={FileText}
          trend="3 vencendo logo"
          color="indigo"
        />
        <StatCard 
          title="Performance Geral" 
          value={`${stats.avgPerformance}%`} 
          icon={Activity}
          trend="Estável"
          color="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Target className="h-5 w-5 text-indigo-600" />
                Métricas em Destaque
              </h2>
              <Button variant="ghost" size="sm" onClick={() => navigate("/metrics")}>
                Ver todas
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metrics?.slice(0, 4).map(metric => (
                <MetricCard 
                  key={metric.id} 
                  metric={metric} 
                  onRegisterValue={() => {
                    setSelectedMetric(metric);
                    setIsMetricFormOpen(true);
                  }}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              Visão por Departamento
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {departments?.map(dept => (
                <DepartmentCard key={dept.id} department={dept} />
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Content */}
        <div className="space-y-8">
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-500" />
              Alertas Recentes
            </h2>
            <div className="space-y-4">
              {alerts?.length > 0 ? (
                alerts.map(alert => (
                  <AlertItem key={alert.id} alert={alert} />
                ))
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-2 opacity-20" />
                  <p>Nenhum alerta ativo</p>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              Planos de Ação
            </h2>
            <div className="space-y-4">
              {actionPlans?.map(plan => (
                <ActionPlanCard key={plan.id} plan={plan} />
              ))}
              <Button 
                variant="outline" 
                className="w-full mt-2"
                onClick={() => navigate("/action-plans")}
              >
                Ver todos os planos
              </Button>
            </div>
          </section>
        </div>
      </div>

      {/* Forms */}
      {selectedMetric && (
        <MetricValueForm
          open={isMetricFormOpen}
          onOpenChange={setIsMetricFormOpen}
          metric={selectedMetric}
          onSave={(data) => saveMetricValue.mutate(data)}
        />
      )}
    </div>
  );
}
