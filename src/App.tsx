/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Trophy, Gamepad2, Disc3, Music } from 'lucide-react';

// --- GAME LOGIC ---
type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }];
const INITIAL_SPEED = 150;

function useSnakeGame() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>('UP');
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const spawnFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point = { x: 5, y: 5 };
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Make sure food is not on snake
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection('UP');
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    spawnFood(INITIAL_SNAKE);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      setDirection(prev => {
        if (e.key === 'ArrowUp' && prev !== 'DOWN') return 'UP';
        if (e.key === 'ArrowDown' && prev !== 'UP') return 'DOWN';
        if (e.key === 'ArrowLeft' && prev !== 'RIGHT') return 'LEFT';
        if (e.key === 'ArrowRight' && prev !== 'LEFT') return 'RIGHT';
        return prev;
      });

      if (e.key === ' ' || e.key === 'Escape') {
        setIsPaused(p => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = { ...head };

        switch (direction) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        // Check Wall Collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          return prevSnake;
        }

        // Check Self Collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          spawnFood(newSnake);
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, Math.max(INITIAL_SPEED - score * 2, 60));
    return () => clearInterval(intervalId);
  }, [snake, direction, food, gameOver, isPaused, score, spawnFood]);

  return { snake, food, gameOver, score, isPaused, resetGame };
}

// --- MUSIC PLAYER LOGIC ---
const TRACKS = [
  { id: 1, title: 'Cybernetic Dreams (AI)', artist: 'NeuralNet Audio', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', duration: '6:12' },
  { id: 2, title: 'Neon Highway (AI)', artist: 'Deep Learning', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', duration: '7:05' },
  { id: 3, title: 'Synthwave Matrix (AI)', artist: 'Generative Models', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', duration: '5:44' },
];

export default function App() {
  // Game State
  const { snake, food, gameOver, score, isPaused, resetGame } = useSnakeGame();

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback prevented", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const skipBack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-between p-4 bg-black overflow-hidden relative font-['VT323']">
      <div className="absolute inset-0 bg-static z-50 mix-blend-screen pointer-events-none"></div>

      {/* --- HEADER --- */}
      <header className="w-full flex justify-between items-end z-10 max-w-[1024px] shrink-0 mb-4 border-b-4 border-[#f0f] pb-2">
        <div className="flex flex-col">
          <h1 className="text-4xl lg:text-5xl font-black glitch-text tracking-widest text-[#0ff]">
            {'>'} SYS.ERR :: S_N_A_K_E
          </h1>
          <p className="text-[14px] tracking-widest text-[#f0f] mt-1 flicker">CRITICAL // MEMORY_CORRUPTION_DETECTED</p>
        </div>
        <div className="flex gap-12 items-end">
          <div className="text-right hidden sm:block">
            <span className="block text-sm text-[#f0f]">HI_SCORE</span>
            <span className="text-2xl text-[#0ff] glitch-text">001840</span>
          </div>
          <div className="text-right">
            <span className="block text-sm text-[#f0f]">STACK_TRACE</span>
            <span className="text-3xl text-[#0ff] glitch-text">{score.toString().padStart(6, '0')}</span>
          </div>
        </div>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-8 w-full max-w-[1024px] min-h-0 relative z-10">
        
        {/* LEFT PANEL: PLAYLIST / INFO */}
        <aside className="hidden lg:flex w-64 p-4 flex-col gap-4 overflow-y-auto shrink-0 max-h-[80%] jarring-border bg-[#111]">
          <h2 className="text-xl text-[#f0f] font-bold mb-2 border-b-2 border-[#fff] pb-1 glitch-text">{`> SELECT_AUDIO`}</h2>
          <div className="flex flex-col gap-3">
            {TRACKS.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setIsPlaying(true);
                }}
                className={`flex items-center text-left gap-3 p-2 transition-all ${
                  currentTrackIndex === idx 
                    ? 'bg-[#0ff] text-[#000] border-2 border-[#f0f]' 
                    : 'hover:bg-[#333] border-2 border-transparent text-[#0ff]'
                }`}
              >
                <div className="overflow-hidden min-w-0">
                  <p className={`text-xl font-bold truncate ${currentTrackIndex === idx ? 'text-[#000]' : 'text-[#0ff]'}`}>{track.title}</p>
                  <p className={`text-sm truncate ${currentTrackIndex === idx ? 'text-[#333]' : 'text-[#f0f]'}`}>{track.artist}</p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* CENTER PANEL: GAME CANVAS */}
        <section className="flex-1 flex items-center justify-center w-full max-w-[500px] shrink-0">
          <div className="relative p-2 jarring-border-alt bg-[#111] w-full aspect-square">
            
            {/* The Grid */}
            <div 
              className="w-full h-full p-1 bg-[#000]"
              style={{
                display: 'grid', gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`, gap: '1px' 
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                
                const isSnakeHead = snake[0].x === x && snake[0].y === y;
                const isSnakeBody = snake.some((segment, idx) => idx !== 0 && segment.x === x && segment.y === y);
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={i} 
                    className={
                      isSnakeHead ? 'snake-head scale-110 relative z-20' :
                      isSnakeBody ? 'snake-body relative z-10' :
                      isFood ? 'food scale-90 relative z-10' :
                      'cell'
                    }
                  />
                );
              })}
            </div>

            {/* Overlays */}
            {(gameOver || isPaused) && (
              <div className="absolute inset-0 bg-[#000]/90 flex flex-col items-center justify-center z-30 m-2 border-4 border-[#f0f]">
                {gameOver ? (
                  <div className="text-center flex flex-col items-center gap-4">
                    <h2 className="text-5xl font-black text-[#f0f] glitch-text uppercase mix-blend-screen">FATAL ERR</h2>
                    <p className="text-3xl text-[#0ff] font-mono">SEGV_AT {score.toString().padStart(6, '0')}</p>
                    <button 
                      onClick={resetGame}
                      className="px-8 py-3 text-[#000] bg-[#0ff] font-bold text-2xl uppercase transition-all hover:bg-[#f0f] border-4 border-[#fff] flicker shadow-[4px_4px_0_#f0f]"
                    >
                      REBOOT.EXE
                    </button>
                  </div>
                ) : (
                  <div className="text-center border-4 border-[#0ff] bg-[#111] p-6 shadow-[4px_4px_0_#f0f]">
                    <h2 className="text-4xl font-black text-[#f0f] glitch-text uppercase mb-4">HALTED</h2>
                    <p className="text-[#0ff] text-xl uppercase tracking-widest flicker">ENTER [SPACE] TO EXEC</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: CONTROLS */}
        <aside className="hidden xl:flex w-64 p-4 flex-col justify-center items-center gap-6 text-center shrink-0 jarring-border bg-[#111]">
          <div className="text-[#f0f] text-2xl border-b-2 border-[#fff] pb-1 glitch-text w-full">{`> INPUT_SYS`}</div>
          <div className="flex flex-col gap-2">
            <div className="w-12 h-12 border-4 border-[#0ff] flex items-center justify-center mx-auto text-2xl bg-[#000] text-[#f0f] shadow-[2px_2px_0_#f0f]">W</div>
            <div className="flex gap-2">
              <div className="w-12 h-12 border-4 border-[#0ff] flex items-center justify-center text-2xl bg-[#000] text-[#f0f] shadow-[2px_2px_0_#f0f]">A</div>
              <div className="w-12 h-12 border-4 border-[#0ff] flex items-center justify-center text-2xl bg-[#000] text-[#f0f] shadow-[2px_2px_0_#f0f]">S</div>
              <div className="w-12 h-12 border-4 border-[#0ff] flex items-center justify-center text-2xl bg-[#000] text-[#f0f] shadow-[2px_2px_0_#f0f]">D</div>
            </div>
          </div>
          <p className="text-xl text-[#0ff] mt-4 flicker drop-shadow-md">AWAITING_INPUT...</p>
        </aside>
      </main>

      {/* --- FOOTER: MUSIC PLAYER --- */}
      <footer className="w-full max-w-[1024px] bg-[#111] p-4 lg:p-6 flex flex-col md:flex-row items-center gap-4 lg:gap-8 z-20 shrink-0 mt-4 border-t-4 border-[#0ff] jarring-border-alt relative">
        
        <div className="absolute top-[-15px] left-4 bg-[#0ff] text-[#000] px-2 border-2 border-[#f0f] text-sm hidden md:block flicker tracking-widest">
          AUDIO_OUT_DAEMON
        </div>

        {/* Track Info */}
        <div className="flex items-center gap-4 w-full md:w-1/4 min-w-0">
          <div className="w-14 h-14 bg-[#000] border-2 border-[#f0f] flex items-center justify-center shrink-0 glitch-text shadow-[2px_2px_0_#0ff]">
            <Music className="w-8 h-8 text-[#0ff]" />
          </div>
          <div className="min-w-0 overflow-hidden">
            <h4 className="font-bold text-2xl text-[#f0f] uppercase truncate glitch-text">{currentTrack.title}</h4>
            <p className="text-lg text-[#0ff] uppercase truncate">{currentTrack.artist}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 flex flex-col items-center gap-4 w-full">
          <div className="flex items-center gap-8">
            <button onClick={skipBack} className="text-[#0ff] hover:text-[#f0f] transition-colors border-2 border-transparent hover:border-[#f0f] p-1">
               <SkipBack className="w-8 h-8 fill-current" />
            </button>
            <button 
              onClick={togglePlay} 
              className="w-16 h-16 border-4 border-[#f0f] flex items-center justify-center text-[#0ff] hover:bg-[#f0f] hover:text-[#000] transition-colors shadow-[4px_4px_0_#0ff]"
            >
              {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
            </button>
            <button onClick={skipForward} className="text-[#0ff] hover:text-[#f0f] transition-colors border-2 border-transparent hover:border-[#f0f] p-1">
               <SkipForward className="w-8 h-8 fill-current" />
            </button>
          </div>
          <div className="w-full max-w-md flex items-center gap-4 bg-[#000] p-2 border-2 border-[#333]">
            <VolumeX className="w-4 h-4 text-[#f0f] shrink-0" />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="flex-1 h-4 bg-[#111] appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-[#0ff] border border-[#f0f]"
              style={{
                background: `linear-gradient(to right, #f0f ${(isMuted ? 0 : volume) * 100}%, #111 ${(isMuted ? 0 : volume) * 100}%)`
              }}
            />
             <Volume2 className="w-4 h-4 text-[#0ff] shrink-0" />
            <audio 
              ref={audioRef} 
              src={currentTrack.url} 
              onEnded={skipForward} 
              preload="metadata"
            />
          </div>
        </div>

        {/* Visualizer (mock) */}
        <div className="hidden md:flex w-1/4 justify-end items-center gap-4">
          <div className={`flex items-end gap-[4px] h-10 border-b-2 border-[#f0f] pb-1 px-2 ${isPlaying ? '' : 'opacity-30'}`}>
              <div className={`w-3 bg-[#0ff] ${isPlaying ? 'animate-[bounce_0.5s_infinite_0ms]' : 'h-2'}`} style={{ height: isPlaying ? '30px' : '6px' }}></div>
              <div className={`w-3 bg-[#f0f] ${isPlaying ? 'animate-[bounce_0.3s_infinite_100ms]' : 'h-4'}`} style={{ height: isPlaying ? '18px' : '10px' }}></div>
              <div className={`w-3 bg-[#0ff] ${isPlaying ? 'animate-[bounce_0.6s_infinite_200ms]' : 'h-3'}`} style={{ height: isPlaying ? '38px' : '5px' }}></div>
              <div className={`w-3 bg-[#f0f] ${isPlaying ? 'animate-[bounce_0.4s_infinite_300ms]' : 'h-1'}`} style={{ height: isPlaying ? '15px' : '2px' }}></div>
              <div className={`w-3 bg-[#0ff] ${isPlaying ? 'animate-[bounce_0.7s_infinite_400ms]' : 'h-5'}`} style={{ height: isPlaying ? '32px' : '8px' }}></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
