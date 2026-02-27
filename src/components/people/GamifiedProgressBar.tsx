import { useTheme } from '../../contexts/ThemeContext';

interface GamifiedProgressBarProps {
  current: number;
  max: number;
  label?: string;
  emoji?: string;
  showMilestones?: boolean;
  color?: 'blue' | 'purple' | 'green' | 'orange' | 'pink' | 'gradient';
}

export function GamifiedProgressBar({
  current,
  max,
  label,
  emoji,
  showMilestones = true,
  color = 'gradient'
}: GamifiedProgressBarProps) {
  const { theme } = useTheme();
  const percentage = Math.min((current / max) * 100, 100);

  const colorStyles = {
    blue: 'from-blue-400 to-blue-600',
    purple: 'from-purple-400 to-purple-600',
    green: 'from-green-400 to-green-600',
    orange: 'from-orange-400 to-orange-600',
    pink: 'from-pink-400 to-pink-600',
    gradient: 'from-purple-500 via-pink-500 to-orange-500'
  };

  const milestones = [25, 50, 75, 100];

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {emoji && <span className="text-lg">{emoji}</span>}
            <span className={`font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
              {label}
            </span>
          </div>
          <div className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {current} / {max}
          </div>
        </div>
      )}

      <div className="relative">
        {/* Background bar */}
        <div className={`h-8 rounded-full overflow-hidden ${
          theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
        } relative`}>
          {/* Progress fill with animation */}
          <div
            className={`h-full bg-gradient-to-r ${colorStyles[color]} transition-all duration-1000 ease-out
              relative overflow-hidden`}
            style={{ width: `${percentage}%` }}
          >
            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent
              animate-shimmer" style={{ backgroundSize: '200% 100%' }} />

            {/* Pulse effect */}
            <div className="absolute inset-0 bg-white/20 animate-pulse" />
          </div>

          {/* Percentage text */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-xs font-bold ${
              percentage > 50 ? 'text-white' : theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              {percentage.toFixed(0)}%
            </span>
          </div>

          {/* Milestones */}
          {showMilestones && milestones.map((milestone) => {
            const reached = percentage >= milestone;
            return (
              <div
                key={milestone}
                className="absolute top-0 bottom-0 w-0.5 bg-white/40"
                style={{ left: `${milestone}%` }}
              >
                <div className={`absolute -top-1 left-1/2 -translate-x-1/2 transition-all ${
                  reached ? 'scale-100 opacity-100' : 'scale-75 opacity-40'
                }`}>
                  <div className={`w-3 h-3 rounded-full ${
                    reached
                      ? 'bg-white border-2 border-yellow-400 shadow-lg shadow-yellow-400/50'
                      : theme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'
                  }`} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Glow effect */}
        {percentage > 0 && (
          <div
            className={`absolute top-0 h-8 bg-gradient-to-r ${colorStyles[color]} rounded-full blur-md opacity-50 -z-10`}
            style={{ width: `${percentage}%` }}
          />
        )}
      </div>

      {/* Level up message */}
      {percentage === 100 && (
        <div className="flex items-center justify-center gap-2 animate-bounce">
          <span className="text-2xl">🎉</span>
          <span className={`font-bold bg-gradient-to-r ${colorStyles[color]} bg-clip-text text-transparent`}>
            Meta alcançada!
          </span>
          <span className="text-2xl">🎉</span>
        </div>
      )}
    </div>
  );
}
