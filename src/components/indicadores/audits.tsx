import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { 
  Plus, 
  Search, 
  ClipboardCheck,
  Filter,
  CheckCircle2,
  XCircle,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AuditForm from "@/components/forms/AuditForm";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const AUDIT_TYPES = [
  { value: "all", label: "Todos os Tipos" },
  { value: "lead", label: "Leads" },
  { value: "deal", label: "Negócios" },
];

const AUDIT_RESULTS = [
  { value: "all", label: "Todos os Resultados" },
  { value: "approved", label: "Aprovado" },
  { value: "inconsistency", label: "Inconsistência" },
];

export default function Audits() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: audits, isLoading } = useQuery({
    queryKey: ["audits"],
    queryFn: () => base44.entities.audit.list({ limit: 100 })
  });

  const filteredAudits = audits?.filter(a => {
    const matchesSearch = a.entity_id?.toLowerCase().includes(search.toLowerCase()) || 
                         a.collaborator_name?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || a.type === typeFilter;
    const matchesResult = resultFilter === "all" || a.result === resultFilter;
    return matchesSearch && matchesType && matchesResult;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Auditorias</h1>
          <p className="text-slate-500">Controle de qualidade e conformidade de processos</p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Auditoria
        </Button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Buscar por ID ou Colaborador..." 
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              {AUDIT_TYPES.map(t => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={resultFilter} onValueChange={setResultFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Resultado" />
            </SelectTrigger>
            <SelectContent>
              {AUDIT_RESULTS.map(r => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/50">
              <TableHead>Data</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>ID Entidade</TableHead>
              <TableHead>Colaborador</TableHead>
              <TableHead>Resultado</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1,2,3,4,5].map(i => (
                <TableRow key={i}>
                  <TableCell colSpan={6} className="h-12 animate-pulse bg-slate-50/50" />
                </TableRow>
              ))
            ) : filteredAudits?.length > 0 ? (
              filteredAudits.map(audit => (
                <TableRow key={audit.id}>
                  <TableCell className="font-medium">
                    {format(new Date(audit.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </TableCell>
                  <TableCell className="capitalize">{audit.type}</TableCell>
                  <TableCell className="font-mono text-xs text-slate-500">{audit.entity_id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center">
                        <User className="h-3 w-3 text-slate-400" />
                      </div>
                      {audit.collaborator_name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={cn(
                      "font-medium",
                      audit.result === "approved" 
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    )}>
                      {audit.result === "approved" ? (
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                      ) : (
                        <XCircle className="h-3 w-3 mr-1" />
                      )}
                      {audit.result === "approved" ? "Aprovado" : "Inconsistência"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">Ver Detalhes</Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                  Nenhuma auditoria encontrada
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AuditForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
      />
    </div>
  );
}
