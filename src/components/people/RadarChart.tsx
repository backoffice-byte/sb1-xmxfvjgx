import { useTheme } from '../../contexts/ThemeContext';

interface RadarChartProps {
  data: {
    label: string;
    value: number;
    maxValue?: number;
  }[];
  size?: number;
}

export function RadarChart({ data, size = 300 }: RadarChartProps) {
  const { theme } = useTheme();
  const centerX = size / 2;
  const centerY = size / 2;
  const maxRadius = size / 2 - 40;
  const levels = 5;

  if (!data || data.length === 0) {
    return (
      <div className={`flex items-center justify-center ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} style={{ width: size, height: size }}>
        <p className="text-sm">Sem dados para exibir</p>
      </div>
    );
  }

  const angleStep = (2 * Math.PI) / data.length;

  const getPoint = (value: number, maxValue: number, index: number) => {
    const angle = angleStep * index - Math.PI / 2;
    const safeValue = isNaN(value) || !isFinite(value) ? 0 : value;
    const safeMaxValue = isNaN(maxValue) || !isFinite(maxValue) || maxValue === 0 ? 100 : maxValue;
    const radius = (safeValue / safeMaxValue) * maxRadius;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  };

  const getLevelPoints = (level: number) => {
    const radius = (maxRadius / levels) * level;
    return data.map((_, index) => {
      const angle = angleStep * index - Math.PI / 2;
      return {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    });
  };

  const dataPoints = data.map((item, index) =>
    getPoint(item.value, item.maxValue || 100, index)
  );

  const pathData = dataPoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x},${point.y}`)
    .join(' ') + ' Z';

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size}>
        {/* Background levels */}
        {Array.from({ length: levels }).map((_, level) => {
          const points = getLevelPoints(level + 1);
          const levelPath = points
            .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x},${point.y}`)
            .join(' ') + ' Z';

          return (
            <path
              key={level}
              d={levelPath}
              fill="none"
              stroke={theme === 'dark' ? '#374151' : '#e5e7eb'}
              strokeWidth="1"
            />
          );
        })}

        {/* Axis lines */}
        {data.map((_, index) => {
          const angle = angleStep * index - Math.PI / 2;
          const endX = centerX + maxRadius * Math.cos(angle);
          const endY = centerY + maxRadius * Math.sin(angle);

          return (
            <line
              key={index}
              x1={centerX}
              y1={centerY}
              x2={endX}
              y2={endY}
              stroke={theme === 'dark' ? '#374151' : '#e5e7eb'}
              strokeWidth="1"
            />
          );
        })}

        {/* Data area */}
        <path
          d={pathData}
          fill={theme === 'dark' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(37, 99, 235, 0.3)'}
          stroke={theme === 'dark' ? '#3b82f6' : '#2563eb'}
          strokeWidth="2"
        />

        {/* Data points */}
        {dataPoints.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4"
            fill={theme === 'dark' ? '#3b82f6' : '#2563eb'}
          />
        ))}

        {/* Labels */}
        {data.map((item, index) => {
          const angle = angleStep * index - Math.PI / 2;
          const labelRadius = maxRadius + 20;
          const labelX = centerX + labelRadius * Math.cos(angle);
          const labelY = centerY + labelRadius * Math.sin(angle);

          return (
            <text
              key={index}
              x={labelX}
              y={labelY}
              textAnchor="middle"
              dominantBaseline="middle"
              className={`text-xs font-medium ${theme === 'dark' ? 'fill-gray-300' : 'fill-gray-700'}`}
            >
              {item.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
