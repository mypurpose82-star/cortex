import { useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { HomeScreen } from './components/layout/HomeScreen';
import { GameScreen } from './components/layout/GameScreen';
import { useGameState } from './hooks/useGameState';
import type { GameMode } from './stores/gameStore';

type Screen = 'home' | 'game';

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const { startNewGame, currentMode } = useGameState();

  const handleStartGame = useCallback((mode: GameMode) => {
    startNewGame(mode);
    setCurrentScreen('game');
  }, [startNewGame]);

  const handleExitGame = useCallback(() => {
    setCurrentScreen('home');
  }, []);

  return (
    <AnimatePresence mode="wait">
      {currentScreen === 'home' ? (
        <HomeScreen key="home" onStartGame={handleStartGame} />
      ) : (
        <GameScreen
          key="game"
          mode={currentMode || 'pattern'}
          onExit={handleExitGame}
        />
      )}
    </AnimatePresence>
  );
}

export default App;
