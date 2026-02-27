import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  Plus, 
  BarChart3,
  Users,
  Target,
  ChevronRight,
  Pencil,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const DEPT_CODES = [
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

const DEFAULT_COLORS = {
  comercial: "#3b82f6",
  qualidade: "#8b5cf6",
  crm: "#06b6d4",
  dados: "#10b981",
  financeiro: "#f59e0b",
  fiscal: "#6366f1",
  dp: "#ec4899",
  gente_cultura: "#f43f5e",
  marketing: "#f97316",
};

export default function Departments() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDept, setNewDept] = useState({ name: "", code: "", manager: "" });

  const { data: departments, isLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: () => base44.entities.department.list()
  });

  const createDept = useMutation({
    mutationFn: (data) => base44.entities.department.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["departments"]);
      setIsAddModalOpen(false);
      setNewDept({ name: "", code: "", manager: "" });
    }
  });

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Departamentos</h1>
          <p className="text-slate-500">Estrutura organizacional e gestão de áreas</p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => setIsAddModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Departamento
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments?.map(dept => (
            <div 
              key={dept.id} 
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden group"
            >
              <div 
                className="h-2 w-full" 
                style={{ backgroundColor: DEFAULT_COLORS[dept.code] || "#cbd5e1" }} 
              />
              <div className="p-6 space-y-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{dept.name}</h3>
                    <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">{dept.code}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Settings className="h-4 w-4 text-slate-400" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Métricas</p>
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-indigo-500" />
                      <span className="font-semibold text-slate-700">12</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Equipe</p>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-500" />
                      <span className="font-semibold text-slate-700">8</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Saúde da Área</span>
                    <span className="font-bold text-indigo-600">85%</span>
                  </div>
                  <Progress value={85} className="h-1.5" />
                </div>

                <Button 
                  className="w-full bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border-none shadow-none"
                  onClick={() => navigate(`/scorecard?dept=${dept.code}`)}
                >
                  Ver Scorecard
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Departamento</DialogTitle>
            <DialogDescription>Cadastre uma nova área na estrutura organizacional</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nome do Departamento</Label>
              <Input 
                placeholder="Ex: Qualidade (QA)" 
                value={newDept.name}
                onChange={e => setNewDept({...newDept, name: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Código Identificador</Label>
              <Select 
                value={newDept.code}
                onValueChange={v => setNewDept({...newDept, code: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um código" />
                </SelectTrigger>
                <SelectContent>
                  {DEPT_CODES.map(c => (
                    <SelectItem key={c.code} value={c.code}>{c.name} ({c.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>Cancelar</Button>
            <Button 
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => createDept.mutate(newDept)}
            >
              Criar Área
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
