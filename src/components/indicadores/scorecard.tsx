import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  BarChart3, 
  Target, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MetricCard from "@/components/dashboard/MetricCard";
import MetricTrendChart from "@/components/charts/MetricTrendChart";
import StatusOverviewChart from "@/components/charts/StatusOverviewChart";
import { cn } from "@/lib/utils";

const DEPARTMENT_INFO = {
  comercial: { name: "Comercial", color: "#3b82f6", icon: "💼" },
  qualidade: { name: "Qualidade (QA)", color: "#10b981", icon: "✅" },
  crm: { name: "CRM / Governança", color: "#8b5cf6", icon: "🔄" },
  dados: { name: "Dados (BI / RevOps)", color: "#f59e0b", icon: "📊" },
  financeiro: { name: "Financeiro", color: "#06b6d4", icon: "💰" },
  fiscal: { name: "Fiscal", color: "#6366f1", icon: "📄" },
  dp: { name: "Departamento Pessoal", color: "#ec4899", icon: "👥" },
  gente_cultura: { name: "Gente & Cultura", color: "#f43f5e", icon: "❤️" },
  marketing: { name: "Marketing", color: "#f97316", icon: "📢" },
};

const CATEGORIES = [
  { id: "produtividade", name: "Produtividade", icon: BarChart3 },
  { id: "qualidade", name: "Qualidade", icon: CheckCircle2 },
  { id: "resultado", name: "Resultado", icon: Target },
  { id: "saude", name: "Saúde", icon: Clock },
];

export default function Scorecard() {
  const navigate = useNavigate();
  const [selectedDept, setSelectedDept] = useState("comercial");
  const [activeTab, setActiveTab] = useState("produtividade");

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["metrics", selectedDept],
    queryFn: () => base44.entities.metric.list({ 
      filter: { department_code: selectedDept } 
    })
  });

  const deptMetrics = metrics || [];
  const categoryMetrics = deptMetrics.filter(m => m.category === activeTab);
  
  const deptInfo = DEPARTMENT_INFO[selectedDept];

  const calculateHealth = () => {
    if (!deptMetrics.length) return 0;
    const withinMeta = deptMetrics.filter(m => m.status === "dentro_meta").length;
    return Math.round((withinMeta / deptMetrics.length) * 100);
  };

  const health = calculateHealth();

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{deptInfo.icon}</span>
              <h1 className="text-3xl font-bold text-slate-900">Scorecard: {deptInfo.name}</h1>
            </div>
            <p className="text-slate-500">Acompanhamento detalhado de performance por categoria</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
          {Object.entries(DEPARTMENT_INFO).map(([code, info]) => (
            <button
              key={code}
              onClick={() => setSelectedDept(code)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                selectedDept === code 
                  ? "bg-indigo-50 text-indigo-600 shadow-sm" 
                  : "text-slate-500 hover:bg-slate-50"
              )}
            >
              {info.name.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-slate-500 font-medium mb-1">Saúde Geral da Área</h3>
            <div className="flex items-end gap-2 mb-4">
              <span className="text-4xl font-bold text-slate-900">{health}%</span>
              <span className={cn(
                "text-sm font-medium mb-1",
                health >= 80 ? "text-emerald-500" : health >= 50 ? "text-amber-500" : "text-rose-500"
              )}>
                {health >= 80 ? "Excelente" : health >= 50 ? "Atenção" : "Crítico"}
              </span>
            </div>
          </div>
          <Progress value={health} className="h-2" />
        </div>

        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-slate-900">Distribuição de Status</h3>
            <Badge variant="outline" className="font-normal">Total: {deptMetrics.length} métricas</Badge>
          </div>
          <div className="h-[120px]">
            <StatusOverviewChart metrics={deptMetrics} />
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100/50 p-1 rounded-xl w-full md:w-auto">
          {CATEGORIES.map(cat => (
            <TabsTrigger 
              key={cat.id} 
              value={cat.id}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <cat.icon className="h-4 w-4" />
              {cat.name}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="space-y-6 outline-none">
          {categoryMetrics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryMetrics.map(metric => (
                <MetricCard key={metric.id} metric={metric} />
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl py-12 text-center">
              <div className="bg-white h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Filter className="h-6 w-6 text-slate-300" />
              </div>
              <h3 className="text-slate-900 font-medium">Nenhuma métrica nesta categoria</h3>
              <p className="text-slate-500 text-sm">Cadastre novos indicadores para esta área</p>
            </div>
          )}

          {categoryMetrics.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-semibold text-slate-900 mb-6">Tendência das Métricas de {CATEGORIES.find(c => c.id === activeTab)?.name}</h3>
              <div className="h-[300px]">
                <MetricTrendChart metrics={categoryMetrics} />
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
