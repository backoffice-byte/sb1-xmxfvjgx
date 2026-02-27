import { useTheme } from '../../contexts/ThemeContext';
import { LucideIcon } from 'lucide-react';

interface GamifiedStatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  emoji?: string;
  trend?: number;
  color?: 'blue' | 'purple' | 'green' | 'orange' | 'pink' | 'cyan';
  maxValue?: number;
  showProgress?: boolean;
}

export function GamifiedStatCard({
  icon: Icon,
  label,
  value,
  emoji,
  trend,
  color = 'blue',
  maxValue,
  showProgress = false
}: GamifiedStatCardProps) {
  const { theme } = useTheme();

  const colorConfig = {
    blue: {
      gradient: 'from-blue-400 to-cyan-500',
      bg: theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100',
      text: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
      glow: 'shadow-blue-500/50'
    },
    purple: {
      gradient: 'from-purple-400 to-pink-500',
      bg: theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-100',
      text: theme === 'dark' ? 'text-purple-400' : 'text-purple-600',
      glow: 'shadow-purple-500/50'
    },
    green: {
      gradient: 'from-green-400 to-emerald-500',
      bg: theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100',
      text: theme === 'dark' ? 'text-green-400' : 'text-green-600',
      glow: 'shadow-green-500/50'
    },
    orange: {
      gradient: 'from-orange-400 to-red-500',
      bg: theme === 'dark' ? 'bg-orange-500/20' : 'bg-orange-100',
      text: theme === 'dark' ? 'text-orange-400' : 'text-orange-600',
      glow: 'shadow-orange-500/50'
    },
    pink: {
      gradient: 'from-pink-400 to-rose-500',
      bg: theme === 'dark' ? 'bg-pink-500/20' : 'bg-pink-100',
      text: theme === 'dark' ? 'text-pink-400' : 'text-pink-600',
      glow: 'shadow-pink-500/50'
    },
    cyan: {
      gradient: 'from-cyan-400 to-teal-500',
      bg: theme === 'dark' ? 'bg-cyan-500/20' : 'bg-cyan-100',
      text: theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600',
      glow: 'shadow-cyan-500/50'
    }
  };

  const config = colorConfig[color];
  const percentage = maxValue ? Math.min((Number(value) / maxValue) * 100, 100) : 0;

  return (
    <div className={`relative p-6 rounded-xl ${
      theme === 'dark' ? 'bg-gray-800' : 'bg-white'
    } shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1
    border-2 border-transparent hover:border-${color}-500 group overflow-hidden`}>

      {/* Animated background */}
      <div className={`absolute inset-0 bg-gradient-to-br ${config.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />

      {/* Floating emoji */}
      {emoji && (
        <div className="absolute -top-2 -right-2 text-4xl opacity-20 group-hover:opacity-40 transition-opacity animate-float">
          {emoji}
        </div>
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          {/* Icon with glow */}
          <div className="relative">
            <div className={`absolute inset-0 bg-gradient-to-r ${config.gradient} rounded-lg blur-md opacity-0 group-hover:opacity-60 transition-opacity`} />
            <div className={`relative p-3 rounded-lg bg-gradient-to-r ${config.gradient}
              transform group-hover:scale-110 transition-transform duration-300`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
          </div>

          {/* Trend indicator */}
          {trend !== undefined && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
              trend >= 0
                ? theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-600'
                : theme === 'dark' ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'
            }`}>
              <span>{trend >= 0 ? '↑' : '↓'}</span>
              <span>{Math.abs(trend).toFixed(1)}%</span>
            </div>
          )}
        </div>

        {/* Value */}
        <div className={`text-4xl font-bold mb-2 bg-gradient-to-r ${config.gradient} bg-clip-text text-transparent`}>
          {value}
        </div>

        {/* Label */}
        <div className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
          {label}
        </div>

        {/* Progress bar */}
        {showProgress && maxValue && (
          <div className="mt-4">
            <div className={`h-2 rounded-full overflow-hidden ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <div
                className={`h-full bg-gradient-to-r ${config.gradient} transition-all duration-700 ease-out relative overflow-hidden`}
                style={{ width: `${percentage}%` }}
              >
                {/* Shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
              </div>
            </div>
            <div className={`mt-1 text-xs text-right font-medium ${config.text}`}>
              {percentage.toFixed(0)}% concluído
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
