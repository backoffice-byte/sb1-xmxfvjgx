import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { User } from 'lucide-react';

interface Audit {
  consultor: string;
  resultado_avaliacao: string;
}

interface ConsultorStatsProps {
  audits: Audit[];
}

export default function ConsultorStats({ audits }: ConsultorStatsProps) {
  const consultorData = audits.reduce((acc, audit) => {
    const consultor = audit.consultor;
    if (!acc[consultor]) {
      acc[consultor] = { total: 0, inconsistencias: 0 };
    }
    acc[consultor].total++;
    if (audit.resultado_avaliacao === 'INCONSISTÊNCIA') {
      acc[consultor].inconsistencias++;
    }
    return acc;
  }, {} as Record<string, { total: number; inconsistencias: number }>);

  const consultorStats = Object.entries(consultorData)
    .map(([nome, data]) => ({
      nome,
      total: data.total,
      inconsistencias: data.inconsistencias,
      percentual: data.total > 0 ? ((data.inconsistencias / data.total) * 100).toFixed(1) : '0.0'
    }))
    .sort((a, b) => b.inconsistencias - a.inconsistencias)
    .slice(0, 10);

  return (
    <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
      <CardHeader>
        <CardTitle className="text-cyan-400 flex items-center gap-2 text-base">
          <User className="w-5 h-5" />
          Top Consultores
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-3">
          {consultorStats.length === 0 ? (
            <p className="text-center text-cyan-300/70 py-4 text-sm">
              Nenhum dado disponível
            </p>
          ) : (
            consultorStats.map((consultor, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg">
                <div className="flex-1">
                  <p className="text-white text-sm font-medium truncate">{consultor.nome}</p>
                  <p className="text-cyan-300/70 text-xs">
                    {consultor.total} auditorias · {consultor.inconsistencias} inconsistências
                  </p>
                </div>
                <div className={`px-2 py-1 rounded text-xs font-bold ${
                  parseFloat(consultor.percentual) > 20
                    ? 'bg-red-500/20 text-red-400'
                    : parseFloat(consultor.percentual) > 10
                    ? 'bg-yellow-500/20 text-yellow-400'
                    : 'bg-green-500/20 text-green-400'
                }`}>
                  {consultor.percentual}%
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
