import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { PieChart, AlertTriangle } from 'lucide-react';

interface Audit {
  resultado_avaliacao: string;
  data_auditoria: string | null;
  motivo_inconsistencia: string | null;
}

interface AuditChartsProps {
  audits: Audit[];
}

export default function AuditCharts({ audits }: AuditChartsProps) {
  // Classificação baseada nas regras de negócio:
  // - Inconsistência: motivo = "Inconsistência"
  // - Qualidade: motivo = "Regular" ou "Inconsistência" (existe apontamento)
  // - Regular: motivo = "OK"

  const inconsistenciaCount = audits.filter(a =>
    a.motivo_inconsistencia === 'Inconsistência' ||
    a.resultado_avaliacao === 'INCONSISTÊNCIA'
  ).length;

  const qualidadeCount = audits.filter(a =>
    a.motivo_inconsistencia === 'Regular' ||
    a.motivo_inconsistencia === 'Inconsistência' ||
    a.resultado_avaliacao === 'QUALIDADE'
  ).length;

  const regularCount = audits.filter(a =>
    a.motivo_inconsistencia === 'OK' ||
    a.resultado_avaliacao === 'REGULAR'
  ).length;

  const completedTotal = inconsistenciaCount + qualidadeCount + regularCount;
  const pieInconsistenciaPercentage = completedTotal > 0 ? (inconsistenciaCount / completedTotal) * 100 : 0;
  const pieQualidadePercentage = completedTotal > 0 ? (qualidadeCount / completedTotal) * 100 : 0;
  const pieRegularPercentage = completedTotal > 0 ? (regularCount / completedTotal) * 100 : 0;

  const circumference = 2 * Math.PI * 70;
  const halfCircumference = circumference / 2;

  let currentOffset = 0;
  const inconsistenciaStroke = (pieInconsistenciaPercentage / 100) * halfCircumference;
  const qualidadeStroke = (pieQualidadePercentage / 100) * halfCircumference;
  const regularStroke = (pieRegularPercentage / 100) * halfCircumference;


  const inconsistencias = audits.filter(a => a.resultado_avaliacao === 'INCONSISTÊNCIA' && a.motivo_inconsistencia);
  const motivosMap = new Map<string, number>();
  inconsistencias.forEach(audit => {
    if (audit.motivo_inconsistencia) {
      motivosMap.set(audit.motivo_inconsistencia, (motivosMap.get(audit.motivo_inconsistencia) || 0) + 1);
    }
  });
  const motivosData = Array.from(motivosMap.entries())
    .map(([motivo, count]) => ({ motivo, count }))
    .sort((a, b) => b.count - a.count);
  const maxMotivo = motivosData.length > 0 ? Math.max(...motivosData.map(m => m.count)) : 1;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-xl border-slate-700/50 shadow-xl">
        <CardHeader className="border-b border-slate-700/50 pb-4">
          <CardTitle className="text-white flex items-center gap-2 text-sm font-semibold tracking-wide">
            <AlertTriangle className="w-4 h-4" />
            MOTIVOS DAS INCONSISTÊNCIAS
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {motivosData.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              Nenhuma inconsistência registrada
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Card */}
              <div className="bg-slate-800/40 rounded-lg p-4 border border-red-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Total de Inconsistências</p>
                    <p className="text-3xl font-bold text-white">
                      {motivosData.reduce((sum, item) => sum + item.count, 0)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Tipos de Motivos</p>
                    <p className="text-3xl font-bold text-red-400">{motivosData.length}</p>
                  </div>
                </div>
              </div>

              {/* Horizontal Bar Chart */}
              <div className="space-y-3">
                {motivosData.map((item, index) => {
                  const percentage = (item.count / maxMotivo) * 100;
                  const totalInconsistencias = motivosData.reduce((sum, item) => sum + item.count, 0);
                  const percentageOfTotal = ((item.count / totalInconsistencias) * 100).toFixed(1);

                  const colors = [
                    { from: '#ef4444', via: '#dc2626', to: '#b91c1c' },
                    { from: '#f97316', via: '#ea580c', to: '#c2410c' },
                    { from: '#f59e0b', via: '#d97706', to: '#b45309' },
                    { from: '#eab308', via: '#ca8a04', to: '#a16207' },
                    { from: '#84cc16', via: '#65a30d', to: '#4d7c0f' },
                    { from: '#22c55e', via: '#16a34a', to: '#15803d' }
                  ];
                  const colorSet = colors[index % colors.length];

                  return (
                    <div key={index} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-xs font-bold text-white bg-slate-700/50 px-2 py-1 rounded">
                            #{index + 1}
                          </span>
                          <span className="text-sm text-gray-200 font-medium">{item.motivo}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-white">{item.count}</span>
                          <span className="text-xs text-gray-400 w-14 text-right">{percentageOfTotal}%</span>
                        </div>
                      </div>
                      <div className="relative h-10 bg-slate-800/50 rounded-lg overflow-hidden backdrop-blur-sm border border-slate-700/50">
                        <div
                          className="absolute top-0 left-0 h-full rounded-lg transition-all duration-700 ease-out group-hover:brightness-110"
                          style={{
                            width: `${percentage}%`,
                            background: `linear-gradient(to right, ${colorSet.from}, ${colorSet.via}, ${colorSet.to})`
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-xl border-slate-700/50 shadow-xl">
        <CardHeader className="border-b border-slate-700/50 pb-4">
          <CardTitle className="text-white flex items-center gap-2 text-sm font-semibold tracking-wide">
            <PieChart className="w-4 h-4" />
            DISTRIBUIÇÃO PERCENTUAL POR STATUS
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-64 h-40">
              <svg className="w-full h-full" viewBox="0 0 200 120">
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                  <filter id="shadow">
                    <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.3"/>
                  </filter>
                </defs>

                <path
                  d="M 30 100 A 70 70 0 0 1 170 100"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="18"
                  strokeLinecap="round"
                />

                {pieInconsistenciaPercentage > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="18"
                    strokeDasharray={`${inconsistenciaStroke} ${circumference}`}
                    strokeDashoffset={circumference * 0.25}
                    className="transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                    filter="url(#glow)"
                  />
                )}

                {pieQualidadePercentage > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke="#eab308"
                    strokeWidth="18"
                    strokeDasharray={`${qualidadeStroke} ${circumference}`}
                    strokeDashoffset={circumference * 0.25 - inconsistenciaStroke}
                    className="transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                    filter="url(#glow)"
                  />
                )}

                {pieRegularPercentage > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="18"
                    strokeDasharray={`${regularStroke} ${circumference}`}
                    strokeDashoffset={circumference * 0.25 - inconsistenciaStroke - qualidadeStroke}
                    className="transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                    filter="url(#glow)"
                  />
                )}

                {(() => {
                  const totalPercentage = pieInconsistenciaPercentage + pieQualidadePercentage + pieRegularPercentage;
                  const pointerAngle = 180 - (totalPercentage * 1.8);
                  const pointerLength = 55;
                  const angleRad = (pointerAngle * Math.PI) / 180;
                  const pointerX = 100 + pointerLength * Math.cos(angleRad);
                  const pointerY = 100 + pointerLength * Math.sin(angleRad);

                  return (
                    <>
                      <line
                        x1="100"
                        y1="100"
                        x2={pointerX}
                        y2={pointerY}
                        stroke="#1e293b"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                        filter="url(#shadow)"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="7"
                        fill="#1e293b"
                        filter="url(#shadow)"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="4"
                        fill="#64748b"
                      />
                    </>
                  );
                })()}
              </svg>

              <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center justify-center">
                <div className="text-3xl font-bold text-white drop-shadow-lg">{completedTotal}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider font-medium">Total</div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-700/50">
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-3 group cursor-pointer">
                <div className="w-4 h-4 rounded-full bg-red-500 shadow-lg group-hover:scale-110 transition-transform"></div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 uppercase tracking-wide">Inconsistência</div>
                  <div className="text-sm font-bold text-white">{inconsistenciaCount} <span className="text-xs text-gray-500">({pieInconsistenciaPercentage.toFixed(1)}%)</span></div>
                </div>
              </div>
              <div className="flex items-center gap-3 group cursor-pointer">
                <div className="w-4 h-4 rounded-full bg-yellow-500 shadow-lg group-hover:scale-110 transition-transform"></div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 uppercase tracking-wide">Qualidade</div>
                  <div className="text-sm font-bold text-white">{qualidadeCount} <span className="text-xs text-gray-500">({pieQualidadePercentage.toFixed(1)}%)</span></div>
                </div>
              </div>
              <div className="flex items-center gap-3 group cursor-pointer">
                <div className="w-4 h-4 rounded-full bg-green-500 shadow-lg group-hover:scale-110 transition-transform"></div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 uppercase tracking-wide">Regular</div>
                  <div className="text-sm font-bold text-white">{regularCount} <span className="text-xs text-gray-500">({pieRegularPercentage.toFixed(1)}%)</span></div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
