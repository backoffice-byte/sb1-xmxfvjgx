import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Save, X } from "lucide-react";

const DEPARTMENTS = [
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

const FREQUENCIES = [
  { value: "diario", label: "Diário" },
  { value: "semanal", label: "Semanal" },
  { value: "mensal", label: "Mensal" },
];

export default function MetricForm({ open, onOpenChange, metric, onSave }) {
  const [formData, setFormData] = useState(metric || {
    name: "",
    department: "",
    frequency: "mensal",
    target: "",
    description: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.(formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{metric ? "Editar Métrica" : "Nova Métrica"}</DialogTitle>
          <DialogDescription>
            Preencha os detalhes do indicador para acompanhamento.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Métrica</Label>
              <Input 
                id="name" 
                placeholder="Ex: Taxa de Conversão" 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Departamento</Label>
                <Select 
                  value={formData.department}
                  onValueChange={v => setFormData({...formData, department: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map(d => (
                      <SelectItem key={d.code} value={d.code}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Frequência</Label>
                <Select 
                  value={formData.frequency}
                  onValueChange={v => setFormData({...formData, frequency: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map(f => (
                      <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target">Meta (Valor Numérico)</Label>
              <Input 
                id="target" 
                type="number" 
                placeholder="0.00"
                value={formData.target}
                onChange={e => setFormData({...formData, target: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição / Regra de Cálculo</Label>
              <Textarea 
                id="description" 
                placeholder="Explique como esta métrica é calculada..."
                className="min-h-[100px]"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="h-4 w-4 mr-2" />
              Salvar Métrica
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
