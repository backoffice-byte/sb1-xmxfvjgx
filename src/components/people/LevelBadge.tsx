import { useTheme } from '../../contexts/ThemeContext';
import { Trophy, Star, Zap, Award } from 'lucide-react';

interface LevelBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function LevelBadge({ score, size = 'md', showLabel = true }: LevelBadgeProps) {
  const { theme } = useTheme();

  const getLevel = () => {
    if (score >= 90) return {
      name: 'Elite',
      icon: Trophy,
      color: 'from-yellow-400 to-orange-500',
      emoji: '🏆',
      borderColor: 'border-yellow-400'
    };
    if (score >= 70) return {
      name: 'Avançado',
      icon: Award,
      color: 'from-purple-400 to-pink-500',
      emoji: '⭐',
      borderColor: 'border-purple-400'
    };
    if (score >= 50) return {
      name: 'Intermediário',
      icon: Star,
      color: 'from-blue-400 to-cyan-500',
      emoji: '🔥',
      borderColor: 'border-blue-400'
    };
    return {
      name: 'Iniciante',
      icon: Zap,
      color: 'from-green-400 to-emerald-500',
      emoji: '✨',
      borderColor: 'border-green-400'
    };
  };

  const level = getLevel();
  const Icon = level.icon;

  const sizeClasses = {
    sm: { container: 'w-16 h-16', icon: 'w-6 h-6', text: 'text-xs', emoji: 'text-lg' },
    md: { container: 'w-24 h-24', icon: 'w-8 h-8', text: 'text-sm', emoji: 'text-2xl' },
    lg: { container: 'w-32 h-32', icon: 'w-12 h-12', text: 'text-base', emoji: 'text-4xl' }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`${sizeClasses[size].container} relative`}>
        {/* Glow effect */}
        <div className={`absolute inset-0 bg-gradient-to-r ${level.color} rounded-full blur-lg opacity-50 animate-pulse`} />

        {/* Main badge */}
        <div className={`relative ${sizeClasses[size].container} rounded-full bg-gradient-to-r ${level.color}
          flex items-center justify-center border-4 ${level.borderColor} shadow-xl
          transform hover:scale-110 transition-transform duration-300`}>
          <span className={sizeClasses[size].emoji}>
            {level.emoji}
          </span>
        </div>

        {/* Sparkles */}
        <div className="absolute -top-1 -right-1 animate-bounce">
          <div className={`w-3 h-3 bg-yellow-300 rounded-full`} />
        </div>
      </div>

      {showLabel && (
        <div className="text-center">
          <div className={`font-bold bg-gradient-to-r ${level.color} bg-clip-text text-transparent ${sizeClasses[size].text}`}>
            {level.name}
          </div>
          <div className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {score.toFixed(0)} pontos
          </div>
        </div>
      )}
    </div>
  );
}
