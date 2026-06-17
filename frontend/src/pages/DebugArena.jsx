import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Award, ArrowRight, RefreshCw, Volume2, VolumeX, Terminal, Cpu } from 'lucide-react';

const DebugArena = () => {
  const { token, API_URL } = useAuth();

  // Categories definition
  const categories = [
    { id: 'languages', title: 'JavaScript Traps', icon: '💛', desc: 'Closure loops, prototype quirks, scopes, and coercion.', color: 'from-amber-500/10 to-orange-500/10 border-orange-500/20 text-orange-600 dark:text-orange-400' },
    { id: 'bugs', title: 'C & Java Hazards', icon: '☕', desc: 'Pointer arithmetic, null dereferences, and buffer errors.', color: 'from-rose-500/10 to-pink-500/10 border-pink-500/20 text-pink-600 dark:text-pink-400' },
    { id: 'riddles', title: 'Logic Loops', icon: '🧠', desc: 'Infinite loops, operator order, and math traps.', color: 'from-violet-500/10 to-indigo-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400' },
    { id: 'future', title: 'Python Pitfalls', icon: '💙', desc: 'Mutable defaults, scopes, and object cache traps.', color: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' }
  ];

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Game Play States
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false); // Controls 3D card flip
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(
    parseInt(localStorage.getItem('debug_arena_best_streak') || localStorage.getItem('bug_best_streak') || '0', 10)
  );
  const [gameState, setGameState] = useState('menu'); // menu, playing, summary

  // Audio setup
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioCtxRef = useRef(null);

  // Confetti particles
  const [particles, setParticles] = useState([]);
  const particleIdRef = useRef(0);
  const animationFrameRef = useRef(null);

  // Initialize Audio Context on first click
  const initAudio = () => {
    if (audioCtxRef.current) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtxRef.current = new AudioContextClass();
  };

  // Sound Synthesizers
  const playSound = (type) => {
    if (!soundEnabled) return;
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    if (type === 'correct') {
      // Satisfying chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(698.46, ctx.currentTime + 0.08); // F5
      osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.16); // A5
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } else if (type === 'incorrect') {
      // Lower square buzzer
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.3);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'flip') {
      // Wooosh sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(250, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.22);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } else if (type === 'complete') {
      // Completion arpeggio
      const notes = [329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
      notes.forEach((freq, idx) => {
        const toneOsc = ctx.createOscillator();
        const toneGain = ctx.createGain();
        toneOsc.type = 'sine';
        toneOsc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.07);

        toneGain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.07);
        toneGain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + idx * 0.07 + 0.02);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.07 + 0.45);

        toneOsc.connect(toneGain);
        toneGain.connect(ctx.destination);
        toneOsc.start(ctx.currentTime + idx * 0.07);
        toneOsc.stop(ctx.currentTime + idx * 0.07 + 0.5);
      });
    }
  };

  // Confetti system
  const triggerConfetti = () => {
    const list = [];
    const colors = ['#F59E0B', '#10B981', '#EC4899', '#3B82F6', '#8B5CF6', '#EF4444'];
    for (let i = 0; i < 70; i++) {
      const id = particleIdRef.current++;
      list.push({
        id,
        x: Math.random() * window.innerWidth,
        y: -10 - Math.random() * 50,
        size: Math.random() * 7 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 4 + 4,
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 6 - 3
      });
    }
    setParticles((prev) => [...prev, ...list]);
  };

  // Confetti update loop
  useEffect(() => {
    if (particles.length === 0) return;

    const updateParticles = () => {
      setParticles((prev) => {
        const next = prev.map((p) => ({
          ...p,
          x: p.x + p.speedX,
          y: p.y + p.speedY,
          rotation: p.rotation + p.rotationSpeed
        })).filter((p) => p.y < window.innerHeight + 20);
        
        if (next.length > 0) {
          animationFrameRef.current = requestAnimationFrame(updateParticles);
        }
        return next;
      });
    };

    animationFrameRef.current = requestAnimationFrame(updateParticles);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [particles.length]);

  // Fetch Category Questions
  const handleSelectCategory = async (catId) => {
    setSelectedCategory(catId);
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch(`${API_URL}/debug-arena?category=${catId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setQuestions(data);
        setCurrentIndex(0);
        setSelectedOption(null);
        setIsFlipped(false);
        setGameState('playing');
      } else {
        setError('Could not retrieve code cards. Please try again.');
      }
    } catch (e) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Flip 3D card
  const handleDrawCard = () => {
    if (isFlipped) return;
    playSound('flip');
    setIsFlipped(true);
  };

  // Evaluation
  const handleSelectOption = (idx) => {
    if (selectedOption !== null) return;
    
    setSelectedOption(idx);
    const correct = questions[currentIndex].correct_index;

    if (idx === correct) {
      playSound('correct');
      triggerConfetti();
      setScore((s) => s + 1);
      
      setStreak((st) => {
        const newStreak = st + 1;
        if (newStreak > bestStreak) {
          setBestStreak(newStreak);
          localStorage.setItem('debug_arena_best_streak', newStreak.toString());
        }
        return newStreak;
      });
    } else {
      playSound('incorrect');
      setStreak(0);
    }
  };

  // Next Question
  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      playSound('flip');
      setIsFlipped(false);
      setSelectedOption(null);
      setTimeout(() => {
        setCurrentIndex((i) => i + 1);
      }, 300);
    } else {
      playSound('complete');
      setGameState('summary');
    }
  };

  // Code visual formatter
  const renderCodeSnippet = (code) => {
    if (!code) return null;
    const lines = code.split('\n');
    return (
      <div className="bg-slate-950 font-mono text-[10px] leading-relaxed text-slate-300 rounded-2xl border border-slate-800 p-4 shadow-inner w-full text-left relative overflow-hidden flex flex-col">
        {/* Editor Topbar Header */}
        <div className="flex justify-between items-center pb-2 mb-2 border-b border-slate-900 text-slate-500 font-sans font-bold select-none text-[8px] uppercase tracking-wider">
          <div className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <span>bug_source_code.{selectedCategory === 'languages' ? 'js' : selectedCategory === 'future' ? 'py' : 'cpp'}</span>
        </div>

        {/* Lines Container */}
        <pre className="m-0 overflow-x-auto select-text font-mono flex-1">
          <code>
            {lines.map((line, idx) => {
              // Simple highlighter rules for comments or variables
              let coloredLine = line;
              if (line.trim().startsWith('//') || line.trim().startsWith('#')) {
                coloredLine = <span className="text-slate-500 font-italic">{line}</span>;
              } else if (line.includes('return') || line.includes('function') || line.includes('def ') || line.includes('import')) {
                // Color keywords
                const parts = line.split(/(return|function|def |import)/);
                coloredLine = parts.map((p, i) => 
                  p === 'return' || p === 'function' || p === 'def ' || p === 'import' 
                    ? <span key={i} className="text-pink-500 font-bold">{p}</span>
                    : p
                );
              }

              return (
                <div key={idx} className="flex hover:bg-slate-900/50">
                  <span className="w-5 text-right text-slate-700 mr-3 border-r border-slate-900/50 pr-1 select-none font-mono">
                    {idx + 1}
                  </span>
                  <span className="font-mono">{coloredLine}</span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    );
  };

  // Main Category Selector Layout
  if (gameState === 'menu') {
    return (
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col justify-center">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 mb-3 border border-violet-200/50">
            <Terminal className="h-3.5 w-3.5" />
            <span>Interactive Code Debugging</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            TalentGlow Debug Arena
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400 max-w-lg mx-auto text-sm sm:text-base">
            Draw code cards with hidden bugs. Inspect the source blocks, choose the correct explanation, and squash the compile error!
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl text-sm bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200 max-w-md mx-auto text-center">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center py-12">
            <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-slate-500 dark:text-slate-400 font-medium">Compiling buggy code blocks via Gemini...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto w-full">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className={`glass-panel border p-5 rounded-2xl flex flex-col items-start text-left bg-gradient-to-b hover:scale-103 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 relative group cursor-pointer ${cat.color}`}
              >
                <span className="text-3xl mb-3 block group-hover:scale-110 transition duration-200">{cat.icon}</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1">{cat.title}</h3>
                <p className="text-xs text-slate-550 dark:text-slate-400 leading-normal">{cat.desc}</p>
                <div className="absolute right-4 bottom-4 h-6 w-6 rounded-full bg-white dark:bg-slate-950 shadow-sm border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-200">
                  ➔
                </div>
              </button>
            ))}
          </div>
        )}

        {/* HUD Stats */}
        <div className="flex items-center justify-center gap-6 mt-12 text-xs font-bold text-slate-450 dark:text-slate-500 border-t border-slate-200/50 dark:border-slate-800/40 pt-6">
          <div className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-amber-500" />
            <span>Best Squashed Streak: {bestStreak}</span>
          </div>
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)} 
            className="flex items-center gap-1.5 hover:text-violet-600 transition"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-violet-500" />
                <span>Audio Synthesis On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-slate-450" />
                <span>Audio Muted</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col items-center justify-center relative overflow-visible">
      {/* Particle Overlay */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="fixed pointer-events-none rounded-sm z-50 transition-transform"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            transform: `rotate(${p.rotation}deg)`,
            opacity: 0.85
          }}
        />
      ))}

      {/* Stats Board */}
      <div className="w-full max-w-lg flex justify-between items-center mb-4 text-xs font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500">
        <div>
          <span>Bug Card {currentIndex + 1} of {questions.length}</span>
        </div>
        <div className="flex gap-4">
          <span className="text-violet-600 dark:text-violet-400">Squashed: {score}</span>
          <span className="text-emerald-500">Streak: {streak} 🔥</span>
        </div>
      </div>

      {/* 3D Card Deck Container */}
      <div className="w-full max-w-lg h-[460px] relative preserve-3d-container mb-6">
        <div 
          className={`absolute w-full h-full rounded-3xl transition-transform duration-500 transform-style-3d cursor-pointer ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
          onClick={!isFlipped ? handleDrawCard : undefined}
        >
          {/* FRONT CARD (Drawn State Cover) */}
          <div className="absolute w-full h-full backface-hidden glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-violet-600/5 via-indigo-600/5 to-purple-600/5">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-3xl shadow-lg shadow-violet-500/25 animate-bounce mb-6">
              🐞
            </div>
            <span className="text-[10px] bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 px-3 py-1 rounded-full font-bold uppercase tracking-wide mb-3">
              {categories.find(c => c.id === selectedCategory)?.title}
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-2">Draw Code Bug Card</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-xs">
              Draw and flip this code block. Examine the compiler structure and isolate the bug line to squash it!
            </p>
            <div className="mt-8 px-4 py-2 border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-600 dark:text-violet-400 rounded-full bg-violet-50/50 dark:bg-violet-950/20 hover:scale-105 transition">
              Draw & Flip Card
            </div>
          </div>

          {/* BACK CARD (Code Snippet Revealed) */}
          <div className="absolute w-full h-full backface-hidden rotate-y-180 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl flex flex-col justify-between p-5 bg-white dark:bg-slate-900 overflow-y-auto">
            
            {/* Header & Category Tag */}
            <div className="flex justify-between items-center mb-2 shrink-0">
              <span className="text-[9px] font-extrabold uppercase tracking-wide bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200/50 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                <Cpu className="h-3 w-3" />
                <span>{currentQuestion?.category || 'Code Bug'}</span>
              </span>
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                {currentQuestion?.question || 'What is causing the bug?'}
              </span>
            </div>

            {/* Formatted Code Terminal block */}
            <div className="flex-1 min-h-[160px] overflow-hidden flex items-stretch py-1">
              {renderCodeSnippet(currentQuestion?.code_snippet)}
            </div>

            {/* Answer Options */}
            <div className="space-y-2 mt-4 shrink-0">
              {currentQuestion?.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = currentQuestion.correct_index === idx;
                
                let optionStyle = 'border-slate-200 dark:border-slate-800 hover:border-violet-300 dark:hover:border-slate-700 bg-slate-50/30 dark:bg-slate-950/15 text-slate-800 dark:text-slate-200';
                
                if (selectedOption !== null) {
                  if (isCorrect) {
                    optionStyle = 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-bold ring-2 ring-emerald-500/20';
                  } else if (isSelected) {
                    optionStyle = 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 font-bold ring-2 ring-rose-500/20';
                  } else {
                    optionStyle = 'border-slate-100 dark:border-slate-800/80 opacity-40 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    disabled={selectedOption !== null}
                    className={`w-full py-2 px-3 rounded-xl border text-left text-[11px] font-semibold leading-snug transition-all duration-250 ${optionStyle}`}
                  >
                    <span className="font-bold mr-2 font-mono">{['A', 'B', 'C', 'D'][idx]}.</span>
                    {option}
                  </button>
                );
              })}
            </div>

            {/* Humorous explanation reveal */}
            <div className="min-h-[52px] flex items-center justify-center shrink-0 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/50">
              {selectedOption !== null && (
                <div className="text-center w-full animate-fade-in">
                  <p className="text-[11px] text-slate-550 dark:text-slate-400 italic leading-snug">
                    <span className="font-bold text-slate-900 dark:text-white not-italic mr-1">
                      {selectedOption === currentQuestion.correct_index ? '✅ BUG SQUASHED!' : '❌ COMPILE ERROR!'}
                    </span>
                    {currentQuestion?.explanation}
                  </p>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="h-12 w-full flex items-center justify-center">
        {selectedOption !== null && (
          <button
            onClick={handleNext}
            className="px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl shadow-md shadow-violet-500/20 transition flex items-center gap-1.5 text-xs animate-pulse-slow"
          >
            <span>{currentIndex + 1 === questions.length ? 'Build Summary' : 'Draw Next Card'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

// Summary Screen
const GameSummary = ({ score, total, streak, best, onRestart }) => {
  return (
    <div className="flex-1 max-w-md w-full mx-auto px-4 py-8 flex flex-col items-center justify-center text-center">
      <div className="glass-panel p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl w-full bg-gradient-to-b from-violet-600/5 via-indigo-600/5 to-transparent">
        <div className="h-16 w-16 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center text-3xl shadow-md mb-6 mx-auto">
          👾
        </div>
        
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-1">Deck Recompiled!</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">All code bug cards resolved in this compiler.</p>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-200/30 rounded-xl">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">Squashed</span>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">{score}/{total}</span>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-200/30 rounded-xl">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">Streak</span>
            <span className="text-lg font-extrabold text-emerald-500">{streak} 🔥</span>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-200/30 rounded-xl">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">Best</span>
            <span className="text-lg font-extrabold text-amber-500">{best} 👑</span>
          </div>
        </div>

        {/* Dynamic score summary */}
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-8 italic">
          {score === total ? "Perfect compile! You cleared the repository of all known bug logs! 🚀" :
           score >= total / 2 ? "Solid debug work! Keep squashing to achieve code purity. 👍" :
           "Warning: High bug density. Compile failures detected. Review explanations to debug. 🛠️"}
        </p>

        <button
          onClick={onRestart}
          className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl shadow-lg shadow-violet-500/20 transition flex items-center justify-center gap-1.5 text-sm"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Draw Another Bug Deck</span>
        </button>
      </div>
    </div>
  );
};

// Wrap DebugArena with State Controller
const DebugArenaController = () => {
  const [score, setScore] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(
    parseInt(localStorage.getItem('debug_arena_best_streak') || localStorage.getItem('bug_best_streak') || '0', 10)
  );
  const [gameState, setGameState] = useState('menu');

  if (gameState === 'summary') {
    return (
      <GameSummary
        score={score}
        total={questions.length}
        streak={streak}
        best={bestStreak}
        onRestart={() => {
          setScore(0);
          setQuestions([]);
          setGameState('menu');
        }}
      />
    );
  }

  return (
    <DebugArena
      score={score}
      setScore={setScore}
      questions={questions}
      setQuestions={setQuestions}
      streak={streak}
      setStreak={setStreak}
      bestStreak={bestStreak}
      setBestStreak={setBestStreak}
      gameState={gameState}
      setGameState={setGameState}
    />
  );
};

export default DebugArenaController;
