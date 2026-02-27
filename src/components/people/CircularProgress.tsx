import { useTheme } from '../../contexts/ThemeContext';

interface CircularProgressProps {
  value: number;
  maxValue?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  showTrend?: boolean;
  trend?: number;
}

export function CircularProgress({
  value,
  maxValue = 100,
  size = 160,
  strokeWidth = 12,
  label,
  sublabel,
  showTrend = false,
  trend = 0
}: CircularProgressProps) {
  const { theme } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const percentage = (value / maxValue) * 100;
  const offset = circumference - (percentage / 100) * circumference;

  const getColor = () => {
    if (percentage >= 80) return theme === 'dark' ? '#10b981' : '#059669';
    if (percentage >= 60) return theme === 'dark' ? '#3b82f6' : '#2563eb';
    if (percentage >= 40) return theme === 'dark' ? '#f59e0b' : '#d97706';
    return theme === 'dark' ? '#ef4444' : '#dc2626';
  };

  const color = getColor();

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Background circle */}
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={theme === 'dark' ? '#1f2937' : '#e5e7eb'}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease',
            }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {value.toFixed(1)}
          </div>
          {sublabel && (
            <div className={`text-sm mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              {sublabel}
            </div>
          )}
        </div>
      </div>

      {label && (
        <div className={`mt-3 text-center text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          {label}
        </div>
      )}

      {showTrend && (
        <div className={`mt-1 text-xs flex items-center gap-1 ${
          trend >= 0
            ? theme === 'dark' ? 'text-green-400' : 'text-green-600'
            : theme === 'dark' ? 'text-red-400' : 'text-red-600'
        }`}>
          <span>{trend >= 0 ? '↑' : '↓'}</span>
          <span>{Math.abs(trend).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
}
