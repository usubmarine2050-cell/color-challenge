import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, RotateCcw, Play, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Types ---
interface Color {
  h: number;
  s: number;
  l: number;
}

interface GameState {
  score: number;
  timeLeft: number;
  isActive: boolean;
  isGameOver: boolean;
  level: number;
  gridSize: number;
}

// --- Constants ---
const INITIAL_TIME = 30;
const INITIAL_GRID_SIZE = 2;
const MAX_GRID_SIZE = 8;

// --- Utils ---
const generateRandomColor = (): Color => ({
  h: Math.floor(Math.random() * 360),
  s: 50 + Math.floor(Math.random() * 40), // 50-90%
  l: 40 + Math.floor(Math.random() * 40), // 40-80%
});

const colorToCss = (c: Color) => `hsl(${c.h}, ${c.s}%, ${c.l}%)`;

const getDifferentColor = (base: Color, level: number): Color => {
  // Start with a large delta (very easy) and decrease it as level increases
  // Level 1: delta = 25
  // Level 50: delta = ~5
  // Level 100: delta = 1
  const delta = Math.max(1, Math.floor(25 * Math.pow(0.96, level - 1)));
  
  // Randomly adjust H, S, or L
  const type = Math.floor(Math.random() * 3);
  const newColor = { ...base };
  const sign = Math.random() > 0.5 ? 1 : -1;

  if (type === 0) {
    // Hue adjustment: 0-360
    newColor.h = (newColor.h + (delta * 2) * sign + 360) % 360;
  } else if (type === 1) {
    // Saturation adjustment: 0-100
    newColor.s = Math.min(100, Math.max(0, newColor.s + delta * sign));
  } else {
    // Lightness adjustment: 0-100
    newColor.l = Math.min(100, Math.max(0, newColor.l + delta * sign));
  }

  return newColor;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    timeLeft: INITIAL_TIME,
    isActive: false,
    isGameOver: false,
    level: 1,
    gridSize: INITIAL_GRID_SIZE,
  });

  const [colors, setColors] = useState<{ base: Color; diff: Color; diffIndex: number } | null>(null);
  const [lastResult, setLastResult] = useState<{ correct: boolean; base: Color; diff: Color } | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startNewRound = useCallback(() => {
    const base = generateRandomColor();
    // Level 1 is difficulty 0. Level 50 is difficulty 50.
    const diff = getDifferentColor(base, gameState.level);
    
    // Grid size logic: 
    // Level 1-3: 2x2
    // Level 4-8: 3x3
    // Level 9-15: 4x4
    // Level 16-25: 5x5
    // ...
    let currentGridSize = 2;
    if (gameState.level > 25) currentGridSize = 8;
    else if (gameState.level > 15) currentGridSize = 5;
    else if (gameState.level > 8) currentGridSize = 4;
    else if (gameState.level > 3) currentGridSize = 3;
    
    currentGridSize = Math.min(currentGridSize, MAX_GRID_SIZE);
    
    const totalBlocks = currentGridSize * currentGridSize;
    const diffIndex = Math.floor(Math.random() * totalBlocks);

    setColors({ base, diff, diffIndex });
    setGameState(prev => ({ ...prev, gridSize: currentGridSize }));
  }, [gameState.level]);

  const startGame = () => {
    setGameState({
      score: 0,
      timeLeft: INITIAL_TIME,
      isActive: true,
      isGameOver: false,
      level: 1,
      gridSize: INITIAL_GRID_SIZE,
    });
    setLastResult(null);
    startNewRound();
  };

  const handleBlockClick = (index: number) => {
    if (!gameState.isActive || !colors) return;

    if (index === colors.diffIndex) {
      // Correct
      setLastResult({ correct: true, base: colors.base, diff: colors.diff });
      setGameState(prev => ({
        ...prev,
        score: prev.score + 1,
        level: prev.level + 1,
        timeLeft: Math.min(INITIAL_TIME, prev.timeLeft + 2), // Bonus time
      }));
      startNewRound();
    } else {
      // Wrong
      setGameState(prev => ({
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 3), // Penalty
      }));
    }
  };

  useEffect(() => {
    if (gameState.isActive && gameState.timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setGameState(prev => {
          if (prev.timeLeft <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return { ...prev, timeLeft: 0, isActive: false, isGameOver: true };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }

    if (gameState.isGameOver) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState.isActive, gameState.isGameOver]);

  const getRank = (score: number) => {
    if (score < 10) return "色彩小白 (Novice)";
    if (score < 20) return "艺术新生 (Art Student)";
    if (score < 35) return "色彩达人 (Color Enthusiast)";
    if (score < 50) return "视觉大师 (Visual Master)";
    return "神级眼力 (Godlike Vision)";
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans p-4 md:p-8 flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-2xl flex justify-between items-end mb-8 border-b border-[#141414] pb-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter uppercase italic font-serif">ChromaVision</h1>
          <p className="text-xs font-mono uppercase opacity-60">Art Student Sensitivity Challenge</p>
        </div>
        <div className="flex gap-6 text-right">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 flex items-center justify-end gap-1">
              <Trophy size={10} /> Score
            </span>
            <span className="text-2xl font-black font-mono">{gameState.score}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 flex items-center justify-end gap-1">
              <Timer size={10} /> Time
            </span>
            <span className={`text-2xl font-black font-mono ${gameState.timeLeft < 10 ? 'text-red-600 animate-pulse' : ''}`}>
              {gameState.timeLeft}s
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {!gameState.isActive && !gameState.isGameOver ? (
            <motion.div
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border-2 border-[#141414] p-8 rounded-3xl shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] text-center max-w-md"
            >
              <div className="w-20 h-20 bg-[#141414] rounded-full flex items-center justify-center mx-auto mb-6">
                <Play className="text-white fill-white ml-1" size={32} />
              </div>
              <h2 className="text-2xl font-black mb-4 uppercase">Ready to test your eyes?</h2>
              <p className="text-sm text-gray-600 mb-8 leading-relaxed">
                Identify the block with the slightly different color. 
                The difference becomes more subtle as you progress.
                <br />
                <span className="font-bold text-[#141414] mt-2 block">Correct: +2s | Wrong: -3s</span>
              </p>
              <button
                onClick={startGame}
                className="w-full bg-[#141414] text-white py-4 rounded-xl font-black uppercase tracking-widest hover:bg-[#333] transition-colors active:scale-95"
              >
                Start Challenge
              </button>
            </motion.div>
          ) : gameState.isGameOver ? (
            <motion.div
              key="gameover"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border-2 border-[#141414] p-8 rounded-3xl shadow-[12px_12px_0px_0px_rgba(20,20,20,1)] text-center w-full"
            >
              <h2 className="text-5xl font-black mb-2 uppercase italic font-serif">Game Over</h2>
              <p className="text-sm font-mono uppercase opacity-50 mb-8">Final Assessment Complete</p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-[#F5F5F0] p-6 rounded-2xl border border-[#141414]/10">
                  <span className="text-[10px] font-mono uppercase opacity-50 block mb-1">Total Score</span>
                  <span className="text-4xl font-black">{gameState.score}</span>
                </div>
                <div className="bg-[#F5F5F0] p-6 rounded-2xl border border-[#141414]/10">
                  <span className="text-[10px] font-mono uppercase opacity-50 block mb-1">Max Level</span>
                  <span className="text-4xl font-black">{gameState.level}</span>
                </div>
              </div>

              <div className="mb-10 text-left border-l-4 border-[#141414] pl-6 py-2">
                <span className="text-[10px] font-mono uppercase opacity-50 block mb-1">Your Rank</span>
                <h3 className="text-2xl font-black uppercase">{getRank(gameState.score)}</h3>
              </div>

              <button
                onClick={startGame}
                className="w-full flex items-center justify-center gap-3 bg-[#141414] text-white py-4 rounded-xl font-black uppercase tracking-widest hover:bg-[#333] transition-colors active:scale-95"
              >
                <RotateCcw size={20} /> Try Again
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="game"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full"
            >
              {/* Grid */}
              <div 
                className="grid gap-2 md:gap-3 w-full aspect-square bg-white p-3 md:p-4 rounded-3xl border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]"
                style={{ 
                  gridTemplateColumns: `repeat(${gameState.gridSize}, 1fr)`,
                  gridTemplateRows: `repeat(${gameState.gridSize}, 1fr)`
                }}
              >
                {colors && Array.from({ length: gameState.gridSize * gameState.gridSize }).map((_, i) => (
                  <motion.button
                    key={i}
                    whileHover={{ scale: 0.98 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => handleBlockClick(i)}
                    className="w-full h-full rounded-lg md:rounded-xl transition-shadow hover:shadow-inner"
                    style={{ 
                      backgroundColor: i === colors.diffIndex ? colorToCss(colors.diff) : colorToCss(colors.base)
                    }}
                  />
                ))}
              </div>

              {/* Info / Feedback */}
              <div className="mt-8 flex justify-between items-center text-xs font-mono uppercase opacity-60">
                <div className="flex items-center gap-2">
                  <Info size={14} />
                  <span>Level {gameState.level} • {gameState.gridSize}x{gameState.gridSize} Grid</span>
                </div>
                {lastResult && (
                  <motion.div 
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2"
                  >
                    {lastResult.correct ? (
                      <span className="text-green-600 flex items-center gap-1"><CheckCircle2 size={14} /> Correct!</span>
                    ) : (
                      <span className="text-red-600 flex items-center gap-1"><AlertCircle size={14} /> Missed</span>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer / Education */}
      <footer className="w-full max-w-2xl mt-12 pt-8 border-t border-[#141414]/10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h4 className="text-[10px] font-mono uppercase font-bold mb-3 flex items-center gap-2">
            <div className="w-1 h-1 bg-[#141414] rounded-full" /> How it works
          </h4>
          <p className="text-[11px] leading-relaxed opacity-70">
            The game manipulates HSL (Hue, Saturation, Lightness) values. As you level up, the delta between the base color and the target block decreases from 15 units to just 1.
          </p>
        </div>
        <div>
          <h4 className="text-[10px] font-mono uppercase font-bold mb-3 flex items-center gap-2">
            <div className="w-1 h-1 bg-[#141414] rounded-full" /> Art Student Tip
          </h4>
          <p className="text-[11px] leading-relaxed opacity-70">
            Try squinting or looking slightly away from the center. Peripheral vision is often more sensitive to subtle luminance changes than direct focus.
          </p>
        </div>
        <div>
          <h4 className="text-[10px] font-mono uppercase font-bold mb-3 flex items-center gap-2">
            <div className="w-1 h-1 bg-[#141414] rounded-full" /> Color Space
          </h4>
          <p className="text-[11px] leading-relaxed opacity-70">
            We use HSL because it mimics human perception more closely than RGB, allowing for more natural-feeling difficulty scaling for artistic training.
          </p>
        </div>
      </footer>
    </div>
  );
}
