import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Save, Target, TrendingUp } from "lucide-react";

export default function MetricValueForm({ open, onOpenChange, metric, onSave }) {
  const [value, setValue] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      metric_id: metric.id,
      metric_name: metric.name,
      department_code: metric.department_code,
      value: parseFloat(value),
      target_value: metric.target_value,
      period_type: metric.frequency,
      notes
    });
    setValue("");
    setNotes("");
  };

  if (!metric) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Lançar Resultado</DialogTitle>
          <DialogDescription>
            Insira o valor realizado para a métrica <strong>{metric.name}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                <Target className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold">Meta Atual</p>
                <p className="text-lg font-bold text-slate-700">{metric.target_value}</p>
              </div>
            </div>
            <TrendingUp className="h-6 w-6 text-slate-200" />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="value">Valor Realizado</Label>
              <Input 
                id="value" 
                type="number" 
                step="0.01"
                placeholder="0.00" 
                value={value}
                onChange={e => setValue(e.target.value)}
                className="text-lg font-semibold"
                required
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Observações / Justificativa</Label>
              <Textarea 
                id="notes" 
                placeholder="Opcional: Descreva o que influenciou este resultado..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="h-4 w-4 mr-2" />
              Salvar Resultado
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
