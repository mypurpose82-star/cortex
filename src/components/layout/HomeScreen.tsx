import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { TokenDisplay } from '../ui/TokenDisplay';
import { StreakCounter } from '../ui/StreakCounter';
import { useUserStore } from '../../stores/userStore';
import type { GameMode } from '../../stores/gameStore';

interface HomeScreenProps {
  onStartGame: (mode: GameMode) => void;
}

interface GameModeCard {
  mode: GameMode;
  title: string;
  description: string;
  icon: string;
  color: string;
  available: boolean;
}

const gameModes: GameModeCard[] = [
  {
    mode: 'pattern',
    title: 'Goods Match',
    description: 'Find matching items on the shelf!',
    icon: '🛒',
    color: '#f59e0b',
    available: true,
  },
  {
    mode: 'logic',
    title: 'Sorting Battle',
    description: 'Clear sorted sequences before overflow!',
    icon: '🧩',
    color: '#8b5cf6',
    available: true,
  },
  {
    mode: 'memory',
    title: 'Container Hunt',
    description: 'Find items in hidden containers',
    icon: '📦',
    color: '#6366f1',
    available: false,
  },
  {
    mode: 'speed',
    title: 'Speed Stock',
    description: 'Stock shelves before time runs out',
    icon: '⚡',
    color: '#ef4444',
    available: false,
  },
  {
    mode: 'creativity',
    title: 'Mix & Match',
    description: 'Create matching product sets',
    icon: '✨',
    color: '#10b981',
    available: false,
  },
];

export function HomeScreen({ onStartGame }: HomeScreenProps) {
  const { cognitiveStats, totalGamesPlayed } = useUserStore();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-950 px-4 py-6">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              CORTEX
            </h1>
            <p className="text-slate-400 text-sm">Sharpen your mind daily</p>
          </div>
          <TokenDisplay size="md" />
        </motion.header>

        {/* Streak Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-800/50 rounded-3xl p-6 mb-6"
        >
          <StreakCounter showMessage size="lg" />
        </motion.section>

        {/* Quick Stats */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-3 gap-3 mb-6"
        >
          <div className="bg-slate-800/50 rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-white">{totalGamesPlayed}</div>
            <div className="text-xs text-slate-400">Games Played</div>
          </div>
          <div className="bg-slate-800/50 rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-indigo-400">
              {Math.round(
                (cognitiveStats.pattern +
                  cognitiveStats.logic +
                  cognitiveStats.memory +
                  cognitiveStats.speed +
                  cognitiveStats.creativity) /
                  5
              )}
            </div>
            <div className="text-xs text-slate-400">Brain Score</div>
          </div>
          <div className="bg-slate-800/50 rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-green-400">{cognitiveStats.pattern}</div>
            <div className="text-xs text-slate-400">Pattern Skill</div>
          </div>
        </motion.section>

        {/* Game Modes */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-lg font-semibold text-white mb-4">Cognitive Arenas</h2>
          <div className="space-y-3">
            {gameModes.map((game, index) => (
              <motion.div
                key={game.mode}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + index * 0.1 }}
              >
                <button
                  onClick={() => game.available && onStartGame(game.mode)}
                  disabled={!game.available}
                  className={`
                    w-full p-4 rounded-2xl text-left
                    transition-all duration-200
                    ${
                      game.available
                        ? 'bg-slate-800/80 hover:bg-slate-700/80 cursor-pointer'
                        : 'bg-slate-800/30 cursor-not-allowed opacity-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                      style={{ backgroundColor: `${game.color}20` }}
                    >
                      {game.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-white">{game.title}</h3>
                        {!game.available && (
                          <span className="text-xs px-2 py-0.5 bg-slate-700 rounded-full text-slate-400">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-400">{game.description}</p>
                    </div>
                    {game.available && (
                      <div
                        className="text-xl"
                        style={{ color: game.color }}
                      >
                        &#8250;
                      </div>
                    )}
                  </div>
                </button>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Quick Play Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-8"
        >
          <Button
            onClick={() => onStartGame('pattern')}
            size="lg"
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
          >
            🛒 Quick Play - Goods Match
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
