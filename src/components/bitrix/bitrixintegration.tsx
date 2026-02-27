import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  RefreshCw, 
  Database, 
  CheckCircle2, 
  XCircle,
  Clock,
  Users,
  Briefcase,
  Activity,
  Building2,
  Phone,
  FileText,
  AlertTriangle,
  Loader2,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const BITRIX_WEBHOOK = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/";

export default function BitrixIntegration() {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);

  const { data: syncHistory, isLoading } = useQuery({
    queryKey: ["bitrix-sync"],
    queryFn: () => base44.entities.bitrix_sync.list({ limit: 10 })
  });

  const syncMutation = useMutation({
    mutationFn: () => {
      setIsSyncing(true);
      // Simula uma chamada de sincronização
      return new Promise(resolve => setTimeout(resolve, 3000));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["bitrix-sync"]);
      toast.success("Sincronização concluída com sucesso!");
      setIsSyncing(false);
    },
    onError: () => {
      toast.error("Erro ao sincronizar com Bitrix24.");
      setIsSyncing(false);
    }
  });

  const entities = [
    { name: "Leads", icon: Users, count: 1240, status: "active" },
    { name: "Negócios (Deals)", icon: Briefcase, count: 856, status: "active" },
    { name: "Atividades", icon: Activity, count: 4520, status: "active" },
    { name: "Empresas", icon: Building2, count: 312, status: "active" },
    { name: "Chamadas", icon: Phone, count: 1890, status: "active" },
    { name: "Tarefas", icon: FileText, count: 645, status: "active" },
  ];

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Integração Bitrix24</h1>
          <p className="text-slate-500">Gerencie a sincronização de dados e webhooks</p>
        </div>
        <Button 
          className="bg-indigo-600 hover:bg-indigo-700"
          onClick={() => syncMutation.mutate()}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Sincronizar Agora
        </Button>
      </div>

      {/* Connection Status */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 text-white">
            <Database className="h-6 w-6" />
            <div>
              <h3 className="font-semibold">Status da Conexão</h3>
              <p className="text-indigo-100 text-xs">Webhook REST API</p>
            </div>
          </div>
          <Badge className="bg-emerald-400/20 text-emerald-50 border-emerald-400/30">
            Conectado
          </Badge>
        </div>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-slate-500">URL do Webhook</p>
              <code className="block p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-200 break-all">
                {BITRIX_WEBHOOK}
              </code>
            </div>
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Configurar
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Entities Grid */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-semibold text-slate-900">Entidades Sincronizadas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {entities.map(entity => (
              <Card key={entity.name} className="border-slate-200 shadow-sm hover:border-indigo-200 transition-colors">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center">
                    <entity.icon className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-slate-900">{entity.name}</h4>
                    <p className="text-xs text-slate-500">{entity.count.toLocaleString()} registros</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Sync History */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-slate-900">Histórico de Sincronização</h2>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [1,2,3].map(i => (
                    <TableRow key={i}>
                      <TableCell colSpan={2} className="h-12 animate-pulse bg-slate-50/50" />
                    </TableRow>
                  ))
                ) : syncHistory?.length > 0 ? (
                  syncHistory.map(sync => (
                    <TableRow key={sync.id}>
                      <TableCell className="text-xs">
                        {format(new Date(sync.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                          Sucesso
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={2} className="h-32 text-center text-slate-400 text-xs">
                      Nenhuma sincronização registrada
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
