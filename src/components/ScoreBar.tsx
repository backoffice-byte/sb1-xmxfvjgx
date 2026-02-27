interface ScoreBarProps {
  value: number;
  maxScore: number;
  onChange: (score: number) => void;
  theme: 'light' | 'dark';
}

export function ScoreBar({ value, maxScore, onChange, theme }: ScoreBarProps) {
  const percentage = (value / maxScore) * 100;
  const normalizedValue = Math.round((value / maxScore) * 10);

  const getBarColor = () => {
    if (percentage <= 50) return 'bg-red-500';
    if (percentage <= 70) return 'bg-yellow-500';
    if (percentage <= 85) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getScoreLabel = () => {
    if (normalizedValue >= 8.5) return { text: 'Excelente', color: 'text-green-600' };
    if (normalizedValue >= 7) return { text: 'Bom', color: 'text-blue-600' };
    if (normalizedValue >= 5) return { text: 'Regular', color: 'text-yellow-600' };
    return { text: 'Insuficiente', color: 'text-red-600' };
  };

  const scoreLabel = getScoreLabel();

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="relative h-6">
        <div className={`h-6 rounded-lg overflow-hidden ${
          theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
        }`}>
          <div
            className={`h-full transition-all duration-300 ${getBarColor()}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <input
          type="range"
          min="0"
          max={maxScore}
          step={maxScore / 10}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
      </div>

      <div className="flex justify-between items-center text-xs">
        <span className={`font-semibold ${scoreLabel.color}`}>
          {value.toFixed(1)}/{maxScore} pts
        </span>
        <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
          {percentage.toFixed(0)}%
        </span>
        <span className={`font-medium ${scoreLabel.color}`}>
          {scoreLabel.text}
        </span>
      </div>
    </div>
  );
}
