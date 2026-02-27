import { useTheme } from '../contexts/ThemeContext';

interface LineChartProps {
  data: Array<{ label: string; value: number }>;
}

export function LineChart({ data }: LineChartProps) {
  const { theme } = useTheme();

  if (data.length === 0) {
    return (
      <div className={`h-64 flex items-center justify-center ${
        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
      }`}>
        <p>Sem dados disponíveis</p>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value), 100);
  const minValue = Math.min(...data.map(d => d.value), 0);
  const range = maxValue - minValue;
  const chartHeight = 200;
  const chartWidth = 100;

  const points = data.map((point, index) => {
    const x = (index / (data.length - 1)) * chartWidth;
    const y = chartHeight - ((point.value - minValue) / range) * chartHeight;
    return { x, y, value: point.value };
  });

  const pathData = points.map((point, index) =>
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
  ).join(' ');

  const areaPath = `${pathData} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;

  return (
    <div className="space-y-4">
      <div className="relative" style={{ height: `${chartHeight}px` }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme === 'dark' ? '#06b6d4' : '#3b82f6'} stopOpacity="0.3" />
              <stop offset="100%" stopColor={theme === 'dark' ? '#06b6d4' : '#3b82f6'} stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d={areaPath}
            fill="url(#lineGradient)"
          />

          <path
            d={pathData}
            fill="none"
            stroke={theme === 'dark' ? '#06b6d4' : '#3b82f6'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => (
            <g key={index}>
              <circle
                cx={point.x}
                cy={point.y}
                r="3"
                fill={theme === 'dark' ? '#06b6d4' : '#3b82f6'}
                className="transition-all hover:r-5"
              />
            </g>
          ))}
        </svg>

        <div className="absolute inset-x-0 top-0 h-full flex items-center justify-between pointer-events-none">
          <div className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
            {minValue}
          </div>
          <div className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
            {maxValue}
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        {data.map((point, index) => (
          <div key={index} className="text-center flex-1">
            <div className={`text-xs ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>{point.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
