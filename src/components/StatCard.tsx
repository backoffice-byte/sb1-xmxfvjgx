import { LucideIcon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'yellow';
}

export function StatCard({ title, value, icon: Icon, subtitle, trend, color = 'blue' }: StatCardProps) {
  const { theme } = useTheme();

  const colorClasses = {
    blue: theme === 'dark'
      ? 'bg-blue-500/20 text-cyan-400 border border-cyan-500/30'
      : 'bg-blue-50 text-blue-600',
    green: theme === 'dark'
      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
      : 'bg-green-50 text-green-600',
    orange: theme === 'dark'
      ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
      : 'bg-orange-50 text-orange-600',
    red: theme === 'dark'
      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
      : 'bg-red-50 text-red-600',
    purple: theme === 'dark'
      ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
      : 'bg-purple-50 text-purple-600',
    yellow: theme === 'dark'
      ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
      : 'bg-yellow-50 text-yellow-600',
  };

  return (
    <div className={`rounded-xl shadow-sm p-6 transition-all hover:scale-105 ${
      theme === 'dark'
        ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
        : 'bg-white border border-gray-200 hover:shadow-md'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className={`text-sm font-medium mb-1 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>{title}</p>
          <p className={`text-2xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>{value}</p>
          {subtitle && (
            <p className={`text-xs mt-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>{subtitle}</p>
          )}
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              <span
                className={`text-xs font-medium ${
                  trend.isPositive ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
              </span>
              <span className={`text-xs ${
                theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
              }`}>vs mês anterior</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
