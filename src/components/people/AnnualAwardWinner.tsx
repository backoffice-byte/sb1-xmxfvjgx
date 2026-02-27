import { useTheme } from '../../contexts/ThemeContext';
import { LucideIcon } from 'lucide-react';

interface AnnualAwardWinnerProps {
  icon: LucideIcon;
  title: string;
  winner?: {
    name: string;
    score: number;
    avatar?: string;
  };
  emoji: string;
  description: string;
}

export function AnnualAwardWinner({
  icon: Icon,
  title,
  winner,
  emoji,
  description
}: AnnualAwardWinnerProps) {
  const { theme } = useTheme();

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`relative p-6 rounded-xl overflow-hidden ${
      winner
        ? 'bg-gradient-to-br from-yellow-400/10 via-orange-400/10 to-red-400/10 border-2 border-yellow-400/50'
        : theme === 'dark' ? 'bg-gray-800 border border-gray-700' : 'bg-gray-100 border border-gray-300'
    } transition-all duration-300 hover:scale-105 group`}>
      {/* Sparkle effects for winners */}
      {winner && (
        <>
          <div className="absolute top-2 right-2 text-2xl animate-bounce">
            ✨
          </div>
          <div className="absolute bottom-2 left-2 text-2xl animate-bounce" style={{ animationDelay: '0.3s' }}>
            ⭐
          </div>
        </>
      )}

      {/* Glow effect for winners */}
      {winner && (
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-xl" />
      )}

      <div className="relative z-10">
        {/* Award Icon and Emoji */}
        <div className="flex items-start justify-between mb-4">
          <div className="relative">
            {winner && (
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg blur-md opacity-50" />
            )}
            <div className={`relative p-3 rounded-lg ${
              winner
                ? 'bg-gradient-to-r from-yellow-400 to-orange-500'
                : theme === 'dark' ? 'bg-gray-700' : 'bg-gray-300'
            }`}>
              <Icon className={`w-6 h-6 ${winner ? 'text-white' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
            </div>
          </div>

          <div className="text-3xl">{emoji}</div>
        </div>

        {/* Title */}
        <h4 className={`text-lg font-bold mb-2 ${
          winner
            ? 'bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent'
            : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
        }`}>
          {title}
        </h4>

        {/* Description */}
        <p className={`text-xs mb-4 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
          {description}
        </p>

        {/* Winner Info */}
        {winner ? (
          <div className={`mt-4 p-4 rounded-lg ${
            theme === 'dark' ? 'bg-gray-900/50' : 'bg-white/80'
          } border border-yellow-400/30`}>
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full blur-md opacity-60 animate-pulse" />
                <div className="relative w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full
                  flex items-center justify-center text-white font-bold border-2 border-yellow-400">
                  {winner.avatar ? (
                    <img src={winner.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    getInitials(winner.name)
                  )}
                </div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center border-2 border-white">
                  <span className="text-xs">👑</span>
                </div>
              </div>

              {/* Winner Details */}
              <div className="flex-1">
                <div className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {winner.name}
                </div>
                <div className="flex items-center gap-2">
                  <div className={`text-sm bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent font-bold`}>
                    {winner.score.toFixed(1)} pontos
                  </div>
                  <span className="text-lg">🏆</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`mt-4 p-4 rounded-lg text-center ${
            theme === 'dark' ? 'bg-gray-900/50' : 'bg-white/80'
          } border border-dashed ${theme === 'dark' ? 'border-gray-700' : 'border-gray-300'}`}>
            <div className="text-4xl mb-2">🔒</div>
            <div className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-600'}`}>
              Aguardando votação
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
