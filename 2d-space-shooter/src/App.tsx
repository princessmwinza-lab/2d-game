import { useState, useEffect } from 'react';
import { GameState, PermanentUpgrade, ScoreRecord } from './types';
import { INITIAL_UPGRADES, DEFAULT_HIGH_SCORES } from './lib/constants';
import { gameAudio } from './lib/audio';
import MainMenu from './components/MainMenu';
import GameCanvas from './components/GameCanvas';
import UpgradesView from './components/UpgradesView';
import HighScoresView from './components/HighScoresView';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  
  // Persistent State values
  const [credits, setCredits] = useState<number>(0);
  const [upgrades, setUpgrades] = useState<PermanentUpgrade[]>(INITIAL_UPGRADES);
  const [highScores, setHighScores] = useState<ScoreRecord[]>([]);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Stats from the immediate last flight session (if any)
  const [sessionResults, setSessionResults] = useState<{
    score: number;
    bossesKilled: number;
    maxMultiplier: number;
  } | null>(null);

  // Seed / Load profiles on launch
  useEffect(() => {
    // 1. Coins load
    const savedCoins = localStorage.getItem('space_shooter_coins');
    if (savedCoins !== null) {
      setCredits(parseInt(savedCoins, 10) || 0);
    } else {
      localStorage.setItem('space_shooter_coins', '0');
    }

    // 2. Upgrades load
    const savedUpgrades = localStorage.getItem('space_shooter_upgrades');
    if (savedUpgrades !== null) {
      try {
        setUpgrades(JSON.parse(savedUpgrades));
      } catch (e) {
        setUpgrades(INITIAL_UPGRADES);
      }
    } else {
      localStorage.setItem('space_shooter_upgrades', JSON.stringify(INITIAL_UPGRADES));
    }

    // 3. HighScores load
    const savedScores = localStorage.getItem('space_shooter_high_scores');
    if (savedScores !== null) {
      try {
        setHighScores(JSON.parse(savedScores));
      } catch (e) {
        setHighScores(DEFAULT_HIGH_SCORES);
      }
    } else {
      localStorage.setItem('space_shooter_high_scores', JSON.stringify(DEFAULT_HIGH_SCORES));
      setHighScores(DEFAULT_HIGH_SCORES);
    }

    // 4. Muted status load
    const savedMute = localStorage.getItem('game_muted');
    if (savedMute !== null) {
      const isM = savedMute === 'true';
      setIsMuted(isM);
      gameAudio.setMuted(isM);
    }
  }, []);

  // Update mute state callback
  const handleMuteToggle = () => {
    const nextMuted = gameAudio.toggleMute();
    setIsMuted(nextMuted);
  };

  // Buy Permanent Upgrade Callback
  const handlePurchaseUpgrade = (id: string) => {
    setUpgrades((prevUpgrades) => {
      const updated = prevUpgrades.map((upgrade) => {
        if (upgrade.id === id) {
          if (credits >= upgrade.cost && upgrade.level < upgrade.maxLevel) {
            const nextLevel = upgrade.level + 1;
            // Linear cost step based on core level
            const nextCost = Math.floor(upgrade.cost * 1.6);
            const remainingCoins = credits - upgrade.cost;

            // Save Coins
            setCredits(remainingCoins);
            localStorage.setItem('space_shooter_coins', String(remainingCoins));

            // Return updated instance
            return {
              ...upgrade,
              level: nextLevel,
              cost: nextCost,
            };
          }
        }
        return upgrade;
      });

      // Save upgrades back to local storage
      localStorage.setItem('space_shooter_upgrades', JSON.stringify(updated));
      return updated;
    });

    gameAudio.playPowerup();
  };

  // Clear Leaderboard
  const handleClearScores = () => {
    localStorage.removeItem('space_shooter_high_scores');
    setHighScores([]);
    gameAudio.playExplosion(true);
  };

  // Handles session completions
  const handleGameFinished = (finalScore: number, bossesKilled: number, maxMultiplier: number) => {
    if (finalScore > 0) {
      setSessionResults({ score: finalScore, bossesKilled, maxMultiplier });
      
      // Update local leaderboard files
      const savedScores = localStorage.getItem('space_shooter_high_scores');
      if (savedScores) {
        try {
          setHighScores(JSON.parse(savedScores));
        } catch (e) {
          // ignore
        }
      }
    }

    // Read Coins back in to update dashboard
    const savedCoins = localStorage.getItem('space_shooter_coins');
    if (savedCoins !== null) {
      setCredits(parseInt(savedCoins, 10));
    }

    setGameState('MENU');
    gameAudio.stopMusic();
  };

  const getHighestScore = () => {
    if (highScores.length === 0) return 0;
    return Math.max(...highScores.map((h) => h.score));
  };

  return (
    <div
      id="root-vessel-container"
      className="flex items-center justify-center w-screen h-screen bg-zinc-950 font-sans antialiased text-zinc-100"
    >
      <div
        id="app-aspect-panel"
        className="relative flex flex-col w-full h-full max-w-[850px] max-h-[850px] shadow-[0_0_80px_rgba(0,0,0,0.92)] border-zinc-900 border overflow-hidden md:rounded-3xl"
      >
        <AnimatePresence mode="wait">
          {gameState === 'MENU' && (
            <motion.div
              key="menu"
              className="w-full h-full"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <MainMenu
                credits={credits}
                highestScore={getHighestScore()}
                onStartGame={() => {
                  setGameState('PLAYING');
                  gameAudio.playLevelUp();
                }}
                onOpenUpgrades={() => {
                  setGameState('UPGRADES');
                  gameAudio.playLaser();
                }}
                onOpenHighScores={() => {
                  setGameState('GAMEOVER'); // leaderboard uses GAMEOVER/leaderboard state routes here
                  gameAudio.playLaser();
                }}
                isMuted={isMuted}
                onMuteToggle={handleMuteToggle}
              />
            </motion.div>
          )}

          {gameState === 'PLAYING' && (
            <motion.div
              key="playing"
              className="w-full h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <GameCanvas
                upgrades={upgrades}
                onGameFinished={handleGameFinished}
                isMuted={isMuted}
                onMuteToggle={handleMuteToggle}
              />
            </motion.div>
          )}

          {gameState === 'UPGRADES' && (
            <motion.div
              key="upgrades"
              className="w-full h-full"
              initial={{ opacity: 0, x: -60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 60 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              <UpgradesView
                upgrades={upgrades}
                credits={credits}
                onPurchaseUpgrade={handlePurchaseUpgrade}
                onBack={() => {
                  setGameState('MENU');
                  gameAudio.playLaser();
                }}
              />
            </motion.div>
          )}

          {gameState === 'GAMEOVER' && (
            <motion.div
              key="leaderboard"
              className="w-full h-full"
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              <HighScoresView
                highScores={highScores}
                onClearScores={handleClearScores}
                onBack={() => {
                  setGameState('MENU');
                  gameAudio.playLaser();
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
