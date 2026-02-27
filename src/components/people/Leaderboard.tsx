import { useTheme } from '../../contexts/ThemeContext';
import { Trophy, Medal, Award, TrendingUp } from 'lucide-react';

interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  avatar?: string;
  subtitle?: string;
  trend?: number;
  sales?: number;
}

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  maxEntries?: number;
  title?: string;
}

export function Leaderboard({ entries, maxEntries = 10, title = 'Top Performers' }: LeaderboardProps) {
  const { theme } = useTheme();

  const sortedEntries = [...entries].sort((a, b) => b.score - a.score).slice(0, maxEntries);

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          bg: 'from-yellow-400 to-orange-500',
          icon: Trophy,
          emoji: '🥇',
          border: 'border-yellow-400',
          glow: 'shadow-yellow-500/50'
        };
      case 2:
        return {
          bg: 'from-gray-300 to-gray-500',
          icon: Medal,
          emoji: '🥈',
          border: 'border-gray-400',
          glow: 'shadow-gray-500/50'
        };
      case 3:
        return {
          bg: 'from-orange-400 to-orange-600',
          icon: Award,
          emoji: '🥉',
          border: 'border-orange-400',
          glow: 'shadow-orange-500/50'
        };
      default:
        return {
          bg: 'from-blue-400 to-blue-600',
          icon: Award,
          emoji: '⭐',
          border: 'border-blue-400',
          glow: 'shadow-blue-500/50'
        };
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600">
          <Trophy className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {title}
          </h3>
          <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Confira os colaboradores com melhor desempenho
          </p>
        </div>
      </div>

      {/* Top 3 Podium */}
      {sortedEntries.length >= 3 && (
        <div className="flex items-end justify-center gap-4 mb-8">
          {/* 2nd Place */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              <div className={`absolute inset-0 bg-gradient-to-r ${getRankStyle(2).bg} rounded-full blur-md opacity-50`} />
              <div className={`relative w-16 h-16 bg-gradient-to-r ${getRankStyle(2).bg} rounded-full
                flex items-center justify-center text-white font-bold border-3 ${getRankStyle(2).border}
                shadow-lg ${getRankStyle(2).glow}`}>
                {sortedEntries[1].avatar ? (
                  <img src={sortedEntries[1].avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  getInitials(sortedEntries[1].name)
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 text-2xl">
                {getRankStyle(2).emoji}
              </div>
            </div>
            <div className={`text-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'} px-4 py-3 rounded-lg h-24`}>
              <div className={`font-bold text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {sortedEntries[1].name.split(' ').slice(0, 2).join(' ')}
              </div>
              <div className={`text-lg font-bold bg-gradient-to-r ${getRankStyle(2).bg} bg-clip-text text-transparent`}>
                {sortedEntries[1].score.toFixed(0)}
              </div>
            </div>
          </div>

          {/* 1st Place */}
          <div className="flex flex-col items-center -mt-6">
            <div className="relative mb-2">
              <div className={`absolute inset-0 bg-gradient-to-r ${getRankStyle(1).bg} rounded-full blur-lg opacity-60 animate-pulse`} />
              <div className={`relative w-20 h-20 bg-gradient-to-r ${getRankStyle(1).bg} rounded-full
                flex items-center justify-center text-white font-bold border-4 ${getRankStyle(1).border}
                shadow-xl ${getRankStyle(1).glow}`}>
                {sortedEntries[0].avatar ? (
                  <img src={sortedEntries[0].avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  getInitials(sortedEntries[0].name)
                )}
              </div>
              <div className="absolute -top-2 -right-2 text-3xl animate-bounce">
                {getRankStyle(1).emoji}
              </div>
            </div>
            <div className={`text-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'} px-4 py-3 rounded-lg h-28`}>
              <div className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {sortedEntries[0].name.split(' ').slice(0, 2).join(' ')}
              </div>
              <div className={`text-2xl font-bold bg-gradient-to-r ${getRankStyle(1).bg} bg-clip-text text-transparent`}>
                {sortedEntries[0].score.toFixed(0)}
              </div>
            </div>
          </div>

          {/* 3rd Place */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              <div className={`absolute inset-0 bg-gradient-to-r ${getRankStyle(3).bg} rounded-full blur-md opacity-50`} />
              <div className={`relative w-16 h-16 bg-gradient-to-r ${getRankStyle(3).bg} rounded-full
                flex items-center justify-center text-white font-bold border-3 ${getRankStyle(3).border}
                shadow-lg ${getRankStyle(3).glow}`}>
                {sortedEntries[2].avatar ? (
                  <img src={sortedEntries[2].avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  getInitials(sortedEntries[2].name)
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 text-2xl">
                {getRankStyle(3).emoji}
              </div>
            </div>
            <div className={`text-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'} px-4 py-3 rounded-lg h-24`}>
              <div className={`font-bold text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {sortedEntries[2].name.split(' ').slice(0, 2).join(' ')}
              </div>
              <div className={`text-lg font-bold bg-gradient-to-r ${getRankStyle(3).bg} bg-clip-text text-transparent`}>
                {sortedEntries[2].score.toFixed(0)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remaining ranks */}
      {sortedEntries.length > 3 && (
        <div className="space-y-2">
          {sortedEntries.slice(3).map((entry, index) => {
            const rank = index + 4;
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all hover:scale-102 ${
                  theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  theme === 'dark' ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'
                }`}>
                  #{rank}
                </div>

                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                  theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'
                }`}>
                  {entry.avatar ? (
                    <img src={entry.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    getInitials(entry.name)
                  )}
                </div>

                <div className="flex-1">
                  <div className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {entry.name}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {entry.subtitle && (
                      <div className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {entry.subtitle}
                      </div>
                    )}
                    {entry.sales !== undefined && entry.sales > 0 && (
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        theme === 'dark' ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-700'
                      }`}>
                        <TrendingUp className="w-3 h-3" />
                        {entry.sales} vendas
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-lg font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                    {entry.score.toFixed(0)}
                  </div>
                  {entry.trend !== undefined && (
                    <div className={`text-xs ${
                      entry.trend >= 0
                        ? theme === 'dark' ? 'text-green-400' : 'text-green-600'
                        : theme === 'dark' ? 'text-red-400' : 'text-red-600'
                    }`}>
                      {entry.trend >= 0 ? '↑' : '↓'} {Math.abs(entry.trend).toFixed(1)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
