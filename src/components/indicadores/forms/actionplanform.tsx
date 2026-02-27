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
import { Save, X, Plus, Trash2 } from "lucide-react";

const PRIORITIES = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "critica", label: "Crítica" }
];

export default function ActionPlanForm({ 
  open, 
  onOpenChange, 
  plan, 
  onSave, 
  metrics = [], 
  collaborators = [] 
}) {
  const [formData, setFormData] = useState(plan || {
    metric_id: "",
    metric_name: "",
    title: "",
    description: "",
    root_cause: "",
    actions: [],
    owner_email: "",
    owner_name: "",
    deadline: "",
    priority: "media",
    trigger_type: "manual"
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addAction = () => {
    setFormData(prev => ({
      ...prev,
      actions: [...prev.actions, { id: Date.now(), text: "", completed: false }]
    }));
  };

  const updateAction = (id, text) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.map(a => a.id === id ? { ...a, text } : a)
    }));
  };

  const removeAction = (id) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.filter(a => a.id !== id)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.(formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? "Editar Plano de Ação" : "Novo Plano de Ação"}</DialogTitle>
          <DialogDescription>
            Defina as ações necessárias para atingir a meta ou corrigir desvios.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>Título do Plano</Label>
              <Input 
                placeholder="Ex: Recuperação de taxa de conversão" 
                value={formData.title}
                onChange={e => handleChange("title", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Métrica Relacionada</Label>
              <Select 
                value={formData.metric_id} 
                onValueChange={v => handleChange("metric_id", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {metrics.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Select 
                value={formData.priority} 
                onValueChange={v => handleChange("priority", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map(p => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select 
                value={formData.owner_email} 
                onValueChange={v => handleChange("owner_email", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {collaborators.map(c => (
                    <SelectItem key={c.email} value={c.email}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Prazo Final</Label>
              <Input 
                type="date" 
                value={formData.deadline}
                onChange={e => handleChange("deadline", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Causa Raiz (O que gerou o desvio?)</Label>
            <Textarea 
              placeholder="Descreva o motivo principal..."
              value={formData.root_cause}
              onChange={e => handleChange("root_cause", e.target.value)}
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Ações Práticas</Label>
              <Button type="button" variant="outline" size="sm" onClick={addAction}>
                <Plus className="h-3 w-3 mr-1" /> Add Ação
              </Button>
            </div>
            <div className="space-y-2">
              {formData.actions.map((action, index) => (
                <div key={action.id} className="flex gap-2">
                  <Input 
                    placeholder={`Ação ${index + 1}`} 
                    value={action.text}
                    onChange={e => updateAction(action.id, e.target.value)}
                  />
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => removeAction(action.id)}
                    className="text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="h-4 w-4 mr-2" />
              Salvar Plano
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
