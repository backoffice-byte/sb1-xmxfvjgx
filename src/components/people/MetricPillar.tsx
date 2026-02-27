import { LucideIcon } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface MetricPillarProps {
  icon: LucideIcon;
  label: string;
  value: number;
  maxValue?: number;
  trend?: number;
  iconColor?: string;
  iconBg?: string;
}

export function MetricPillar({
  icon: Icon,
  label,
  value,
  maxValue = 100,
  trend,
  iconColor = 'text-blue-500',
  iconBg = 'bg-blue-100'
}: MetricPillarProps) {
  const { theme } = useTheme();
  const percentage = (value / maxValue) * 100;

  const getScoreColor = () => {
    if (percentage >= 80) return theme === 'dark' ? 'text-green-400' : 'text-green-600';
    if (percentage >= 60) return theme === 'dark' ? 'text-blue-400' : 'text-blue-600';
    if (percentage >= 40) return theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600';
    return theme === 'dark' ? 'text-red-400' : 'text-red-600';
  };

  const getTrendColor = () => {
    if (!trend) return '';
    return trend >= 0
      ? theme === 'dark' ? 'text-green-400' : 'text-green-600'
      : theme === 'dark' ? 'text-red-400' : 'text-red-600';
  };

  return (
    <div className={`p-4 rounded-xl ${
      theme === 'dark' ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
    } hover:shadow-lg transition-all duration-200`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`p-3 rounded-lg ${iconBg}`}>
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        {trend !== undefined && (
          <div className={`text-xs font-medium ${getTrendColor()} flex items-center`}>
            <span>{trend >= 0 ? '↑' : '↓'}</span>
            <span>{Math.abs(trend).toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          {label}
        </div>

        <div className={`text-3xl font-bold ${getScoreColor()}`}>
          {value.toFixed(1)}
        </div>

        {/* Progress bar */}
        <div className={`w-full h-2 rounded-full overflow-hidden ${
          theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
        }`}>
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage >= 80
                ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                : percentage >= 60
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500'
                : percentage >= 40
                ? 'bg-gradient-to-r from-yellow-500 to-amber-500'
                : 'bg-gradient-to-r from-red-500 to-rose-500'
            }`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
