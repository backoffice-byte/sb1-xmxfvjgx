import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Save, X, Plus, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const AUDIT_TYPES = [
  { value: "lead", label: "Lead" },
  { value: "negocio", label: "Negócio" },
  { value: "atividade", label: "Atividade" },
  { value: "processo", label: "Processo" }
];

const DEFAULT_CHECKLIST = [
  { id: 1, text: "Dados de contato estão corretos?", checked: false },
  { id: 2, text: "Histórico de interação preenchido?", checked: false },
  { id: 3, text: "Próxima atividade agendada?", checked: false },
  { id: 4, text: "Campos obrigatórios preenchidos?", checked: false },
];

export default function AuditForm({ open, onOpenChange, audit, onSave, collaborators = [] }) {
  const [formData, setFormData] = useState(audit || {
    type: "lead",
    entity_id: "",
    collaborator_email: "",
    collaborator_name: "",
    result: "approved",
    checklist: DEFAULT_CHECKLIST,
    observations: ""
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleCheck = (id) => {
    setFormData(prev => ({
      ...prev,
      checklist: prev.checklist.map(item => 
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.(formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{audit ? "Editar Auditoria" : "Nova Auditoria"}</DialogTitle>
          <DialogDescription>
            Realize a verificação de conformidade de um registro ou processo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de Auditoria</Label>
              <Select 
                value={formData.type} 
                onValueChange={v => handleChange("type", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {AUDIT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>ID da Entidade (Bitrix24)</Label>
              <Input 
                placeholder="Ex: 12345" 
                value={formData.entity_id}
                onChange={e => handleChange("entity_id", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Colaborador Auditado</Label>
              <Select 
                value={formData.collaborator_email} 
                onValueChange={v => handleChange("collaborator_email", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o colaborador" />
                </SelectTrigger>
                <SelectContent>
                  {collaborators.map(c => (
                    <SelectItem key={c.email} value={c.email}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <Label>Checklist de Verificação</Label>
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              {formData.checklist.map(item => (
                <div key={item.id} className="flex items-center space-x-3">
                  <Checkbox 
                    id={`item-${item.id}`} 
                    checked={item.checked}
                    onCheckedChange={() => toggleCheck(item.id)}
                  />
                  <label 
                    htmlFor={`item-${item.id}`}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {item.text}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label>Resultado Final</Label>
            <RadioGroup 
              value={formData.result} 
              onValueChange={v => handleChange("result", v)}
              className="flex gap-4"
            >
              <div className={cn(
                "flex-1 flex items-center space-x-2 border rounded-lg p-3 cursor-pointer transition-colors",
                formData.result === "approved" ? "bg-emerald-50 border-emerald-200" : "bg-white border-slate-200"
              )}>
                <RadioGroupItem value="approved" id="approved" />
                <Label htmlFor="approved" className="flex items-center cursor-pointer text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Aprovado
                </Label>
              </div>
              <div className={cn(
                "flex-1 flex items-center space-x-2 border rounded-lg p-3 cursor-pointer transition-colors",
                formData.result === "inconsistency" ? "bg-rose-50 border-rose-200" : "bg-white border-slate-200"
              )}>
                <RadioGroupItem value="inconsistency" id="inconsistency" />
                <Label htmlFor="inconsistency" className="flex items-center cursor-pointer text-rose-700">
                  <XCircle className="h-4 w-4 mr-2" /> Inconsistência
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label>Observações Adicionais</Label>
            <Textarea 
              placeholder="Detalhes sobre a auditoria..."
              value={formData.observations}
              onChange={e => handleChange("observations", e.target.value)}
              className="min-h-[100px]"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="h-4 w-4 mr-2" />
              Finalizar Auditoria
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
