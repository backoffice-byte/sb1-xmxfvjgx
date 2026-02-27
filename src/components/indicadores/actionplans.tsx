import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  Plus, 
  Search, 
  FileText,
  Filter,
  Clock,
  CheckCircle2,
  AlertTriangle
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ActionPlanCard from "@/components/dashboard/ActionPlanCard";
import ActionPlanForm from "@/components/forms/ActionPlanForm";

const STATUS_TABS = [
  { value: "all", label: "Todos" },
  { value: "pendente", label: "Pendentes" },
  { value: "em_andamento", label: "Em Andamento" },
  { value: "concluido", label: "Concluídos" },
];

export default function ActionPlans() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["action-plans"],
    queryFn: () => base44.entities.action_plan.list({ limit: 100 })
  });

  const filteredPlans = plans?.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                         p.metric_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Planos de Ação</h1>
          <p className="text-slate-500">Gestão de melhorias e correções de indicadores</p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Plano
        </Button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Buscar por título ou métrica..." 
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-full md:w-auto">
            <TabsList>
              {STATUS_TABS.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlans?.map(plan => (
            <ActionPlanCard key={plan.id} plan={plan} />
          ))}
          
          {filteredPlans?.length === 0 && (
            <div className="col-span-full bg-slate-50 border border-dashed border-slate-200 rounded-2xl py-20 text-center">
              <div className="bg-white h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <FileText className="h-8 w-8 text-slate-300" />
              </div>
              <h3 className="text-slate-900 font-medium text-lg">Nenhum plano de ação encontrado</h3>
              <p className="text-slate-500">Ajuste seus filtros ou crie um novo plano</p>
            </div>
          )}
        </div>
      )}

      <ActionPlanForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
      />
    </div>
  );
}
