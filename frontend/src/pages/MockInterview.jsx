import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Mic, MicOff, Volume2, ArrowRight, Save, Clock, 
  CheckCircle, ShieldAlert, Sparkles, HelpCircle 
} from 'lucide-react';

const MockInterview = () => {
  const { id: interviewId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, API_URL } = useAuth();

  // Load initial questions list and mode passed from setup
  const initialQuestions = location.state?.questions || [];
  const mode = location.state?.mode || 'standard';

  const [questions, setQuestions] = useState(initialQuestions);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes (120 seconds) per question
  
  const [isRecording, setIsRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [savingStatus, setSavingStatus] = useState('saved'); // 'saving', 'saved', 'error'
  const [error, setError] = useState('');

  // Speech APIs Refs
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  const currentQuestionObj = questions[currentIdx] || null;

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (e) => {
        let transcript = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          transcript += e.results[i][0].transcript;
        }
        setUserAnswer((prev) => prev + ' ' + transcript);
        setSavingStatus('saving');
        setTimeout(() => setSavingStatus('saved'), 800);
      };

      rec.onerror = (e) => {
        console.error('Speech recognition error:', e.error);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Handle Question Text-to-Speech (TTS)
  const speakQuestion = () => {
    if ('speechSynthesis' in window && currentQuestionObj) {
      // Cancel previous utterances first
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentQuestionObj.question);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Speak question automatically when question index changes in voice mode
  useEffect(() => {
    if (currentQuestionObj) {
      setUserAnswer('');
      setTimeLeft(120);
      
      if (mode === 'voice') {
        // Delay speech slightly to allow page load
        const t = setTimeout(() => {
          speakQuestion();
        }, 500);
        return () => clearTimeout(t);
      }
    }
  }, [currentIdx, questions]);

  // Question Timer Countdown
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [currentIdx, questions]);

  const handleAutoSubmit = () => {
    // If timer expires, automatically advance
    handleSubmitAnswer();
  };

  // Handle Recording Toggle
  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert('Speech Recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  // Submit answer and load next question
  const handleSubmitAnswer = async () => {
    if (!currentQuestionObj) return;
    
    // Stop recording if active
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }

    // Stop speaking
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setEvaluating(true);
    setError('');

    const isLastQuestion = currentIdx === 4 || (mode === 'dynamic' && questions.length >= 5);

    try {
      const res = await fetch(`${API_URL}/submit-answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          answer_id: currentQuestionObj.answer_id,
          user_answer: userAnswer,
          mode: mode,
          is_last: isLastQuestion
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Error submitting answer.');
      }

      if (isLastQuestion) {
        // Last question submitted, redirect to final report
        navigate(`/results/${interviewId}`);
      } else {
        if (mode === 'dynamic' && data.next_question) {
          // Dynamic Mode: Append newly generated question from backend
          setQuestions((prev) => [...prev, data.next_question]);
          setCurrentIdx((prev) => prev + 1);
        } else {
          // Standard / Voice Mode: Just move to next pre-loaded question
          setCurrentIdx((prev) => prev + 1);
        }
      }

    } catch (err) {
      console.error(err);
      setError(err.message || 'Evaluation failed. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  // Auto-save input feedback simulator
  const handleTextChange = (e) => {
    setUserAnswer(e.target.value);
    setSavingStatus('saving');
    // Simulate minor delay
    if (window.saveTimeout) clearTimeout(window.saveTimeout);
    window.saveTimeout = setTimeout(() => {
      setSavingStatus('saved');
    }, 600);
  };

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (questions.length === 0) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20">
        <div className="p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
          No questions loaded. Please restart the interview.
        </div>
        <button onClick={() => navigate('/setup')} className="mt-4 px-4 py-2 bg-violet-600 text-white rounded-xl">
          Go to Setup
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 relative">
      {/* Header Info */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 capitalize">
            <Sparkles className="h-3.5 w-3.5" />
            {mode} Mode
          </span>
          <h2 className="text-sm font-semibold text-slate-400 mt-2">
            QUESTION {currentIdx + 1} OF {mode === 'dynamic' ? '5 (Dynamic)' : questions.length}
          </h2>
        </div>

        {/* Timer */}
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold font-mono transition-colors duration-300 ${
          timeLeft < 30 
            ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-300 text-rose-600 dark:text-rose-400 animate-pulse' 
            : 'glass-panel border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-350'
        }`}>
          <Clock className="h-4 w-4" />
          <span>{formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Evaluating Overlay */}
      {evaluating && (
        <div className="absolute inset-0 z-40 bg-slate-900/60 backdrop-blur-md flex flex-col items-center justify-center rounded-2xl">
          <div className="p-8 glass-panel rounded-2xl border border-slate-700 max-w-sm text-center shadow-2xl">
            <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Analyzing Response...</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
              Gemini is assessing technical correctness, completeness, clarity, and communication quality.
            </p>
          </div>
        </div>
      )}

      {/* Main Question Panel */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl space-y-6">
        {/* Question Text */}
        <div className="flex gap-4 items-start bg-slate-50 dark:bg-slate-900/40 p-5 rounded-2xl">
          <div className="flex-1">
            <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 leading-snug">
              {currentQuestionObj?.question}
            </p>
          </div>
          <button
            onClick={speakQuestion}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow text-slate-500 hover:text-violet-600 hover:scale-105 transition"
            title="Read question aloud"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        {/* Input Area */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Type your answer below:
            </label>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Save className="h-3.5 w-3.5" />
              <span>{savingStatus === 'saving' ? 'Auto-saving...' : 'Auto-saved'}</span>
            </div>
          </div>

          <textarea
            value={userAnswer}
            onChange={handleTextChange}
            rows="8"
            placeholder="Write a clear, comprehensive answer. Mention architecture, coding details, or technical definitions as applicable..."
            className="block w-full px-4 py-3 bg-white dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 sm:text-sm resize-none shadow-inner"
          />
        </div>

        {error && (
          <div className="p-3 bg-rose-50 text-rose-600 text-sm rounded-xl border border-rose-100">
            {error}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4 sm:justify-between sm:items-center pt-2">
          {/* Voice Input capture */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleRecording}
                className={`w-full sm:w-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition ${
                  isRecording 
                    ? 'bg-rose-600 text-white' 
                    : 'bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{isRecording ? 'Stop Recording' : 'Answer with Voice'}</span>
              </button>

              {isRecording && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-xl h-10">
                  <svg className="w-24 h-6 text-rose-500 dark:text-rose-455" viewBox="0 0 100 20">
                    <path d="M 0,10 Q 12.5,2 25,10 T 50,10 T 75,10 T 100,10" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-wave-1" />
                    <path d="M 0,10 Q 12.5,18 25,10 T 50,10 T 75,10 T 100,10" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" className="animate-wave-2" />
                    <path d="M 0,10 Q 12.5,5 25,10 T 50,10 T 75,10 T 100,10" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.3" className="animate-wave-3" />
                  </svg>
                </div>
              )}
            </div>
            
            <p className="text-[11px] text-slate-400 mt-1 sm:mt-0 sm:ml-1 text-center sm:text-left">
              Speak clearly. Dictation will append to the typing field.
            </p>
          </div>

          {/* Action Trigger */}
          <button
            onClick={handleSubmitAnswer}
            disabled={evaluating}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-md hover:shadow-violet-600/30 transition disabled:opacity-50"
          >
            <span>{currentIdx === 4 || (mode === 'dynamic' && questions.length >= 5) ? 'Submit & Finish' : 'Submit & Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MockInterview;
