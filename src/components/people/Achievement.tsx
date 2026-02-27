import { useTheme } from '../../contexts/ThemeContext';
import { LucideIcon } from 'lucide-react';

interface AchievementProps {
  icon: LucideIcon;
  title: string;
  description: string;
  earned: boolean;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
  emoji?: string;
}

export function Achievement({
  icon: Icon,
  title,
  description,
  earned,
  rarity = 'common',
  emoji
}: AchievementProps) {
  const { theme } = useTheme();

  const rarityConfig = {
    common: {
      gradient: 'from-gray-400 to-gray-600',
      border: 'border-gray-400',
      glow: 'shadow-gray-500/50',
      label: 'Comum'
    },
    rare: {
      gradient: 'from-blue-400 to-blue-600',
      border: 'border-blue-400',
      glow: 'shadow-blue-500/50',
      label: 'Raro'
    },
    epic: {
      gradient: 'from-purple-400 to-pink-600',
      border: 'border-purple-400',
      glow: 'shadow-purple-500/50',
      label: 'Épico'
    },
    legendary: {
      gradient: 'from-yellow-400 to-orange-600',
      border: 'border-yellow-400',
      glow: 'shadow-yellow-500/50',
      label: 'Lendário'
    }
  };

  const config = rarityConfig[rarity];

  return (
    <div
      className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
        earned
          ? `${config.border} shadow-lg ${config.glow} hover:scale-105 cursor-pointer`
          : theme === 'dark'
          ? 'border-gray-700 opacity-50 grayscale'
          : 'border-gray-300 opacity-50 grayscale'
      } ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}
    >
      {/* Rarity indicator */}
      {earned && (
        <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold
          bg-gradient-to-r ${config.gradient} text-white`}>
          {config.label}
        </div>
      )}

      {/* Icon with glow */}
      <div className="flex items-start gap-4">
        <div className={`relative flex-shrink-0`}>
          {earned && (
            <div className={`absolute inset-0 bg-gradient-to-r ${config.gradient} rounded-lg blur-md opacity-60`} />
          )}
          <div className={`relative p-3 rounded-lg ${
            earned
              ? `bg-gradient-to-r ${config.gradient}`
              : theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
          }`}>
            <Icon className={`w-8 h-8 ${earned ? 'text-white' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
          </div>
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {emoji && <span className="text-xl">{emoji}</span>}
            <h4 className={`font-bold ${
              earned
                ? theme === 'dark' ? 'text-white' : 'text-gray-900'
                : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`}>
              {title}
            </h4>
          </div>
          <p className={`text-sm ${
            earned
              ? theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
              : theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
          }`}>
            {description}
          </p>
        </div>
      </div>

      {/* Earned badge */}
      {earned && (
        <div className="absolute -bottom-2 -right-2">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center
            border-2 border-white shadow-lg">
            <span className="text-white text-xs">✓</span>
          </div>
        </div>
      )}

      {/* Locked overlay */}
      {!earned && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`text-4xl ${theme === 'dark' ? 'text-gray-700' : 'text-gray-300'}`}>
            🔒
          </div>
        </div>
      )}
    </div>
  );
}
