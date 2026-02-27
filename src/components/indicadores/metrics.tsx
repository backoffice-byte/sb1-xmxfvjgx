import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  Plus, 
  Search, 
  Filter, 
  SlidersHorizontal,
  Target,
  LayoutGrid,
  List
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MetricCard from "@/components/dashboard/MetricCard";
import MetricForm from "@/components/forms/MetricForm";
import MetricValueForm from "@/components/forms/MetricValueForm";

const DEPARTMENTS = [
  { code: "all", name: "Todas as Áreas" },
  { code: "comercial", name: "Comercial" },
  { code: "qualidade", name: "Qualidade (QA)" },
  { code: "crm", name: "CRM / Governança" },
  { code: "dados", name: "Dados (BI / RevOps)" },
  { code: "financeiro", name: "Financeiro" },
  { code: "fiscal", name: "Fiscal" },
  { code: "dp", name: "Departamento Pessoal" },
  { code: "gente_cultura", name: "Gente & Cultura" },
  { code: "marketing", name: "Marketing" },
];

const CATEGORIES = [
  { value: "all", label: "Todas as Categorias" },
  { value: "produtividade", label: "Produtividade" },
  { value: "qualidade", label: "Qualidade" },
  { value: "resultado", label: "Resultado" },
  { value: "saude", label: "Saúde" },
];

const STATUS = [
  { value: "all", label: "Todos os Status" },
  { value: "dentro_meta", label: "Dentro da Meta" },
  { value: "fora_meta", label: "Fora da Meta" },
];

export default function Metrics() {
  const queryClient = useQueryClient();
  const [view, setView] = useState("grid");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  
  const [isMetricFormOpen, setIsMetricFormOpen] = useState(false);
  const [isRecordValueOpen, setIsRecordValueOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState(null);

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["metrics"],
    queryFn: () => base44.entities.metric.list({ limit: 100 })
  });

  const filteredMetrics = metrics?.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === "all" || m.department_code === deptFilter;
    const matchesCat = catFilter === "all" || m.category === catFilter;
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    return matchesSearch && matchesDept && matchesCat && matchesStatus;
  });

  const saveMetricValue = useMutation({
    mutationFn: (data) => base44.entities.metric_history.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["metrics"]);
      setIsRecordValueOpen(false);
    }
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Métricas</h1>
          <p className="text-slate-500">Gerencie e acompanhe todos os indicadores</p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => setIsMetricFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Métrica
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Buscar métrica..." 
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Tabs value={view} onValueChange={setView} className="hidden md:flex">
              <TabsList>
                <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                <TabsTrigger value="list"><List className="h-4 w-4" /></TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Área" />
            </SelectTrigger>
            <SelectContent>
              {DEPARTMENTS.map(d => (
                <SelectItem key={d.code} value={d.code}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS.map(s => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className={view === "grid" 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          : "space-y-3"
        }>
          {filteredMetrics?.map(metric => (
            <MetricCard 
              key={metric.id} 
              metric={metric} 
              onRegisterValue={() => {
                setSelectedMetric(metric);
                setIsRecordValueOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <MetricForm 
        open={isMetricFormOpen} 
        onOpenChange={setIsMetricFormOpen} 
      />

      {selectedMetric && (
        <MetricValueForm
          open={isRecordValueOpen}
          onOpenChange={setIsRecordValueOpen}
          metric={selectedMetric}
          onSave={(data) => saveMetricValue.mutate(data)}
        />
      )}
    </div>
  );
}
