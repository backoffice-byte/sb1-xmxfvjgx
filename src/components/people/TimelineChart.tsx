import { useTheme } from '../../contexts/ThemeContext';

interface TimelineDataPoint {
  label: string;
  value: number;
  color?: string;
}

interface TimelineChartProps {
  data: TimelineDataPoint[][];
  labels: string[];
  height?: number;
  showGrid?: boolean;
  showLegend?: boolean;
  legendLabels?: string[];
}

export function TimelineChart({
  data,
  labels,
  height = 300,
  showGrid = true,
  showLegend = true,
  legendLabels = []
}: TimelineChartProps) {
  const { theme } = useTheme();
  const width = 800;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  if (!data || data.length === 0 || !labels || labels.length === 0) {
    return (
      <div className={`flex items-center justify-center h-[${height}px] ${
        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
      }`}>
        <p className="text-sm">Sem dados para exibir</p>
      </div>
    );
  }

  // Calculate max value for scaling
  const allValues = data.flat().map(d => d.value).filter(v => !isNaN(v) && isFinite(v));
  const maxValue = allValues.length > 0 ? Math.max(...allValues, 100) : 100;
  const minValue = allValues.length > 0 ? Math.min(...allValues, 0) : 0;

  const getX = (index: number) => {
    if (labels.length <= 1) {
      return padding.left + chartWidth / 2;
    }
    return padding.left + (index * chartWidth) / (labels.length - 1);
  };

  const getY = (value: number) => {
    if (isNaN(value) || !isFinite(value)) {
      return padding.top + chartHeight / 2;
    }
    const range = maxValue - minValue;
    if (range === 0) {
      return padding.top + chartHeight / 2;
    }
    const ratio = (value - minValue) / range;
    return padding.top + chartHeight - ratio * chartHeight;
  };

  const defaultColors = [
    theme === 'dark' ? '#3b82f6' : '#2563eb',
    theme === 'dark' ? '#10b981' : '#059669',
    theme === 'dark' ? '#f59e0b' : '#d97706',
    theme === 'dark' ? '#8b5cf6' : '#7c3aed',
  ];

  return (
    <div className="w-full overflow-x-auto">
      <svg width={width} height={height} className="w-full">
        {/* Grid lines */}
        {showGrid && (
          <>
            {[0, 25, 50, 75, 100].map((value) => {
              const y = getY(value);
              return (
                <g key={value}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke={theme === 'dark' ? '#374151' : '#e5e7eb'}
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding.left - 10}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className={`text-xs ${theme === 'dark' ? 'fill-gray-400' : 'fill-gray-600'}`}
                  >
                    {value}
                  </text>
                </g>
              );
            })}
          </>
        )}

        {/* X-axis labels */}
        {labels.map((label, index) => (
          <text
            key={index}
            x={getX(index)}
            y={height - padding.bottom + 20}
            textAnchor="middle"
            className={`text-xs ${theme === 'dark' ? 'fill-gray-400' : 'fill-gray-600'}`}
          >
            {label}
          </text>
        ))}

        {/* Data lines */}
        {data.map((series, seriesIndex) => {
          const color = series[0]?.color || defaultColors[seriesIndex % defaultColors.length];
          const pathData = series
            .map((point, index) => {
              const x = getX(index);
              const y = getY(point.value);
              return `${index === 0 ? 'M' : 'L'} ${x},${y}`;
            })
            .join(' ');

          return (
            <g key={seriesIndex}>
              {/* Line */}
              <path
                d={pathData}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Points */}
              {series.map((point, index) => (
                <circle
                  key={index}
                  cx={getX(index)}
                  cy={getY(point.value)}
                  r="5"
                  fill={color}
                  className="hover:r-7 transition-all cursor-pointer"
                >
                  <title>{`${labels[index]}: ${point.value.toFixed(1)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      {showLegend && legendLabels.length > 0 && (
        <div className="flex flex-wrap gap-4 mt-4 justify-center">
          {legendLabels.map((label, index) => (
            <div key={index} className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: defaultColors[index % defaultColors.length] }}
              />
              <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                {label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
