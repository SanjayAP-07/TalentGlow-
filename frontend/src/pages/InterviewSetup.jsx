import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Code, Database, Cpu, Globe, Braces, UserCheck, 
  BrainCircuit, ShieldAlert, Sparkles, Volume2, AlignLeft, CheckCircle2, Gamepad
} from 'lucide-react';

const InterviewSetup = () => {
  const { token, API_URL } = useAuth();
  const navigate = useNavigate();

  const [domains, setDomains] = useState([]);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [difficulty, setDifficulty] = useState('beginner');
  const [mode, setMode] = useState('standard'); // 'standard', 'voice', 'dynamic'
  
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDomains();
  }, []);

  const fetchDomains = async () => {
    try {
      const res = await fetch(`${API_URL}/domains`);
      if (res.ok) {
        const data = await res.json();
        setDomains(data);
        if (data.length > 0) {
          setSelectedDomain(data[0].id);
        }
      } else {
        setError('Failed to fetch interview domains.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (!selectedDomain) return;
    setStarting(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/start-interview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          domain_id: selectedDomain,
          difficulty,
          mode
        })
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || 'Could not start interview.');
      }

      // Navigate to interview page with initial state
      navigate(`/interview/${result.interview_id}`, { 
        state: { 
          questions: result.questions,
          mode: result.mode
        } 
      });

    } catch (err) {
      console.error(err);
      setError(err.message || 'Could not initiate mock session.');
      setStarting(false);
    }
  };

  // Helper to match domain names to modern developer icons
  const getDomainIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('java')) return <Code className="h-6 w-6" />;
    if (n.includes('python')) return <Braces className="h-6 w-6" />;
    if (n.includes('c programming')) return <Code className="h-6 w-6" />;
    if (n.includes('dbms')) return <Database className="h-6 w-6" />;
    if (n.includes('operating')) return <Cpu className="h-6 w-6" />;
    if (n.includes('networks')) return <Globe className="h-6 w-6" />;
    if (n.includes('data structures') || n.includes('algorithms')) return <BrainCircuit className="h-6 w-6" />;
    if (n.includes('hr')) return <UserCheck className="h-6 w-6" />;
    return <Sparkles className="h-6 w-6" />;
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Loading domains configuration...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Select Your Domain & Difficulty
        </h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Tailor your AI interviewer setup. Get standard or speech-driven preparation.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl text-sm bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200">
          {error}
        </div>
      )}

      {/* Steps Grid */}
      <div className="space-y-8">
        {/* Step 1: Select Domain */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <span className="flex items-center justify-center h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900 text-violet-600 dark:text-violet-400 text-xs font-bold">1</span>
            <span>Choose Domain Area</span>
          </h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {domains.map((dom) => {
              const isSelected = selectedDomain === dom.id;
              return (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => setSelectedDomain(dom.id)}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all duration-200 group relative ${
                    isSelected 
                      ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 ring-2 ring-violet-500/20' 
                      : 'border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-900/20 hover:border-violet-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className={`p-3 rounded-lg mb-2 transition duration-200 ${
                    isSelected 
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20' 
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-800'
                  }`}>
                    {getDomainIcon(dom.domain_name)}
                  </div>
                  <span className="text-sm font-semibold truncate w-full">{dom.domain_name}</span>
                  {isSelected && (
                    <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-violet-600 dark:text-violet-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2 & 3 Side by Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Difficulty */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="flex items-center justify-center h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900 text-violet-600 dark:text-violet-400 text-xs font-bold">2</span>
              <span>Set Difficulty Level</span>
            </h3>
            <div className="flex gap-2">
              {['beginner', 'intermediate', 'advanced'].map((lvl) => {
                const isSelected = difficulty === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`flex-1 py-3 px-4 rounded-xl border text-center font-medium capitalize text-sm transition ${
                      isSelected 
                        ? 'border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-500/20' 
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-350'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interview Mode */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="flex items-center justify-center h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900 text-violet-600 dark:text-violet-400 text-xs font-bold">3</span>
              <span>Select Mode</span>
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'standard', name: 'Standard', icon: <AlignLeft className="h-4 w-4" /> },
                { id: 'voice', name: 'Voice AI', icon: <Volume2 className="h-4 w-4" /> },
                { id: 'dynamic', name: 'Dynamic', icon: <Sparkles className="h-4 w-4" /> }
              ].map((m) => {
                const isSelected = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-center text-xs gap-1 font-medium transition ${
                      isSelected 
                        ? 'border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-500/20' 
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-350'
                    }`}
                    title={
                      m.id === 'voice' ? 'TTS question voice & Speech to Text answers' :
                      m.id === 'dynamic' ? 'Dynamic follow-up questions adapted from your responses' :
                      'Standard text questions'
                    }
                  >
                    {m.icon}
                    <span>{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="text-center pt-2">
          <button
            onClick={handleStart}
            disabled={starting || !selectedDomain}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl shadow-lg shadow-violet-500/35 hover:shadow-violet-600/40 transition disabled:opacity-50 text-base"
          >
            {starting ? (
              <>
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Preparing Interview Environment...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                <span>Begin Mock Interview</span>
              </>
            )}
          </button>

          {/* Debug Arena Tip */}
          <div className="flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400 mt-4">
            <Gamepad className="h-4 w-4 text-violet-500 animate-pulse-slow" />
            <span>Nervous?</span>
            <Link to="/debug-arena" className="text-violet-600 dark:text-violet-400 font-semibold hover:underline">
              Warm up your brain with a quick round in the Debug Arena! 🧠
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewSetup;
