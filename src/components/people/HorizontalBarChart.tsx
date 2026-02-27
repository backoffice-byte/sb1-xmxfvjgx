import { useTheme } from '../../contexts/ThemeContext';

interface BarData {
  label: string;
  value: number;
  maxValue?: number;
  color?: string;
}

interface HorizontalBarChartProps {
  data: BarData[];
  height?: number;
  showValues?: boolean;
}

export function HorizontalBarChart({
  data,
  height = 400,
  showValues = true
}: HorizontalBarChartProps) {
  const { theme } = useTheme();

  const defaultColors = [
    theme === 'dark' ? '#3b82f6' : '#2563eb',
    theme === 'dark' ? '#10b981' : '#059669',
    theme === 'dark' ? '#f59e0b' : '#d97706',
    theme === 'dark' ? '#8b5cf6' : '#7c3aed',
    theme === 'dark' ? '#ec4899' : '#db2777',
    theme === 'dark' ? '#06b6d4' : '#0891b2',
  ];

  if (!data || data.length === 0) {
    return (
      <div className={`flex items-center justify-center py-8 ${
        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
      }`}>
        <p className="text-sm">Sem dados para exibir</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {data.map((item, index) => {
        const safeValue = isNaN(item.value) || !isFinite(item.value) ? 0 : item.value;
        const maxValue = item.maxValue || 100;
        const safeMaxValue = isNaN(maxValue) || !isFinite(maxValue) || maxValue === 0 ? 100 : maxValue;
        const percentage = (safeValue / safeMaxValue) * 100;
        const color = item.color || defaultColors[index % defaultColors.length];

        return (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                {item.label}
              </span>
              {showValues && (
                <span className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {safeValue.toFixed(1)}
                </span>
              )}
            </div>

            <div className={`relative w-full h-8 rounded-lg overflow-hidden ${
              theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'
            }`}>
              <div
                className="absolute left-0 top-0 h-full rounded-lg transition-all duration-700 ease-out"
                style={{
                  width: `${Math.min(percentage, 100)}%`,
                  background: `linear-gradient(90deg, ${color} 0%, ${color}dd 100%)`
                }}
              />

              {/* Gradient overlay for depth */}
              <div
                className="absolute left-0 top-0 h-1/2 rounded-lg"
                style={{
                  width: `${Math.min(percentage, 100)}%`,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, transparent 100%)'
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
