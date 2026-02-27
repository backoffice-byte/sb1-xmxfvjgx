import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { ClipboardCheck, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Audit {
  resultado_avaliacao: string;
  consultor?: string | null;
  motivo_inconsistencia?: string | null;
}

interface StatsCardsProps {
  audits: Audit[];
}

export default function StatsCards({ audits }: StatsCardsProps) {
  const [totalCount, setTotalCount] = useState(0);
  const [pendentesCount, setPendentesCount] = useState(0);

  useEffect(() => {
    loadCounts();

    const interval = setInterval(() => {
      loadCounts();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadCounts = async () => {
    try {
      const { count: total } = await supabase
        .from('audits')
        .select('*', { count: 'exact', head: true })
        .not('consultor', 'is', null);

      const { count: pendentes } = await supabase
        .from('audits')
        .select('*', { count: 'exact', head: true })
        .eq('resultado_avaliacao', 'PENDENTE')
        .not('consultor', 'is', null);

      setTotalCount(total || 0);
      setPendentesCount(pendentes || 0);
    } catch (error) {
      console.error('Erro ao carregar contagens:', error);
    }
  };

  const inconsistencias = audits.filter(a => a.resultado_avaliacao === 'INCONSISTÊNCIA').length;
  const regulares = audits.filter(a => a.resultado_avaliacao === 'REGULAR').length;

  const inconsistenciasPercentage = totalCount > 0 ? ((inconsistencias / totalCount) * 100).toFixed(1) : '0';
  const regularesPercentage = totalCount > 0 ? ((regulares / totalCount) * 100).toFixed(1) : '0';
  const pendentesPercentage = totalCount > 0 ? ((pendentesCount / totalCount) * 100).toFixed(1) : '0';

  const stats = [
    {
      title: 'TOTAL DE AUDITORIAS',
      count: totalCount,
      percentage: '100%',
      icon: ClipboardCheck,
      color: 'text-white',
      iconBgColor: 'bg-yellow-500/20',
      iconColor: 'text-yellow-400',
      borderColor: 'border-yellow-500/50'
    },
    {
      title: 'PENDENTE',
      count: pendentesCount,
      percentage: `${pendentesPercentage}%`,
      icon: Clock,
      color: 'text-white',
      iconBgColor: 'bg-cyan-500/20',
      iconColor: 'text-cyan-400',
      borderColor: 'border-cyan-500/50'
    },
    {
      title: 'REGULAR',
      count: regulares,
      percentage: `${regularesPercentage}%`,
      icon: CheckCircle2,
      color: 'text-white',
      iconBgColor: 'bg-green-500/20',
      iconColor: 'text-green-400',
      borderColor: 'border-green-500/50'
    },
    {
      title: 'INCONSISTÊNCIA',
      count: inconsistencias,
      percentage: `${inconsistenciasPercentage}%`,
      icon: AlertTriangle,
      color: 'text-white',
      iconBgColor: 'bg-red-500/20',
      iconColor: 'text-red-400',
      borderColor: 'border-red-500/50'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <Card
          key={index}
          className={`bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-xl border ${stat.borderColor} shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 group overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/0 to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <CardContent className="p-5 relative z-10">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-gray-400 text-xs font-semibold mb-3 uppercase tracking-wider">{stat.title}</p>
                <p className={`text-5xl font-bold ${stat.color} mb-2 group-hover:scale-105 transition-transform duration-300`}>
                  {stat.count}
                </p>
                <p className="text-sm text-gray-400 font-medium">
                  {stat.percentage} do total
                </p>
              </div>
              <div className={`${stat.iconBgColor} p-3 rounded-xl ring-1 ring-white/10 group-hover:scale-110 transition-all duration-300`}>
                <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
              </div>
            </div>
          </CardContent>
          <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.iconBgColor.replace('/20', '/50')} opacity-50 group-hover:opacity-100 transition-opacity duration-300`}></div>
        </Card>
      ))}
    </div>
  );
}
