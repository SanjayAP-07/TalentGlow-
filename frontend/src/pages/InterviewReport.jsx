import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Award, ArrowLeft, RefreshCw, ThumbsUp, AlertTriangle, BookOpen, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';

const InterviewReport = () => {
  const { id: interviewId } = useParams();
  const navigate = useNavigate();
  const { token, API_URL } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Track which questions are expanded for viewing feedback detail
  const [expandedQs, setExpandedQs] = useState({});

  useEffect(() => {
    fetchResults();
  }, [interviewId]);

  const fetchResults = async () => {
    try {
      const res = await fetch(`${API_URL}/results/${interviewId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const result = await res.json();
        setData(result);
        
        // Auto expand first question feedback
        if (result.questions && result.questions.length > 0) {
          setExpandedQs({ [result.questions[0].id]: true });
        }
      } else {
        setError('Failed to load interview report details.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedQs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Assembling final AI evaluation report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20 px-4">
        <div className="p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
          {error}
        </div>
        <button onClick={fetchResults} className="mt-4 px-4 py-2 bg-violet-600 text-white rounded-xl">
          Retry
        </button>
      </div>
    );
  }

  const { interview, overall_score, questions: qaList, summary, recommended_topics } = data;
  
  // Score percentage for gauge
  const scorePercent = overall_score * 10;
  
  // Dynamic color for score banner
  let gradeColor = 'text-rose-500';
  let gradeBg = 'bg-rose-500/10';
  let ratingText = 'Needs Practice';
  
  if (overall_score >= 7.5) {
    gradeColor = 'text-emerald-500';
    gradeBg = 'bg-emerald-500/10';
    ratingText = 'Excellent Performance';
  } else if (overall_score >= 5.0) {
    gradeColor = 'text-violet-500';
    gradeBg = 'bg-violet-500/10';
    ratingText = 'Good / Satisfactory';
  }

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
      {/* Back to Dashboard */}
      <div className="mb-6">
        <Link 
          to="/dashboard" 
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {/* Overview Block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Score Ring Gauge */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-md flex flex-col items-center justify-center text-center">
          <h3 className="text-sm font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-4">Overall Score</h3>
          
          <div className="relative h-36 w-36 flex items-center justify-center">
            {/* SVG Ring */}
            <svg className="w-full h-full transform -rotate-90">
              <circle 
                cx="72" cy="72" r="58" 
                className="stroke-slate-150 dark:stroke-slate-850" 
                strokeWidth="10" 
                fill="transparent" 
              />
              <circle 
                cx="72" cy="72" r="58" 
                className={
                  overall_score >= 7.5 ? "stroke-emerald-500" :
                  overall_score >= 5.0 ? "stroke-violet-500" :
                  "stroke-rose-500"
                } 
                strokeWidth="10" 
                fill="transparent" 
                strokeDasharray={364}
                strokeDashoffset={364 - (364 * scorePercent) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-4xl font-extrabold text-slate-850 dark:text-white">{overall_score}</span>
              <span className="text-sm text-slate-450 block mt-0.5">/10</span>
            </div>
          </div>
          
          <span className={`inline-block mt-4 px-3 py-1 rounded-full text-xs font-bold ${gradeBg} ${gradeColor}`}>
            {ratingText}
          </span>
        </div>

        {/* AI Performance Summary */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-md md:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 mb-2">
              <Award className="h-5 w-5" />
              <h3 className="font-bold text-base text-slate-850 dark:text-white">AI Evaluation Summary</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {summary}
            </p>
          </div>
          
          <div className="pt-4 border-t border-slate-150 dark:border-slate-800/50 mt-4 flex justify-between items-center text-xs text-slate-400">
            <span>Interview Domain: <strong className="text-slate-650 dark:text-slate-250 font-semibold">{interview.domain_name}</strong></span>
            <span>Date: <strong>{new Date(interview.date).toLocaleDateString()}</strong></span>
          </div>
        </div>
      </div>

      {/* Recommended Topics & Detailed Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Learning topics */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
            <h3 className="text-sm font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span>Recommended Topics</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {recommended_topics.map((topic, i) => (
                <span 
                  key={i} 
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-750"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="text-center">
            <button 
              onClick={() => navigate('/setup')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold shadow-md hover:shadow-violet-600/30 transition"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retake Practice</span>
            </button>
          </div>
        </div>

        {/* Right Side: Question List breakdowns */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-slate-850 dark:text-white">Question-wise Breakdown</h3>

          {qaList.map((qa, index) => {
            const isExpanded = expandedQs[qa.id];
            const qScore = qa.score;
            const feedback = qa.feedback || {};

            let badgeColor = 'bg-rose-50 text-rose-600 border-rose-100';
            if (qScore >= 7.5) {
              badgeColor = 'bg-emerald-50 text-emerald-600 border-emerald-105';
            } else if (qScore >= 5.0) {
              badgeColor = 'bg-violet-50 text-violet-600 border-violet-105';
            }

            return (
              <div 
                key={qa.id} 
                className="glass-panel rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden shadow-sm hover:shadow-md transition duration-200"
              >
                {/* Header Toggle */}
                <button 
                  onClick={() => toggleExpand(qa.id)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 focus:outline-none"
                >
                  <div className="flex-1">
                    <span className="text-xs text-slate-400 font-bold">QUESTION {index + 1}</span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 mt-1 pr-4 truncate max-w-[420px]">
                      {qa.question}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-2 py-1 rounded-lg border ${badgeColor}`}>
                      Score: {qScore}/10
                    </span>
                    {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                  </div>
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-150 dark:border-slate-800/50 space-y-4 text-sm bg-slate-50/20 dark:bg-slate-900/10">
                    {/* User Answer */}
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">Your Response:</h4>
                      <p className="text-slate-700 dark:text-slate-300 italic bg-white dark:bg-slate-850/20 p-3 rounded-xl border border-slate-200/60 dark:border-slate-750/30">
                        {qa.user_answer || "No answer was recorded."}
                      </p>
                    </div>

                    {/* AI Feedback - Strengths & Weaknesses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Strengths */}
                      <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/30 rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold text-xs uppercase tracking-wider mb-1">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span>Strengths</span>
                        </div>
                        <p className="text-slate-650 dark:text-slate-300 text-xs leading-relaxed">
                          {feedback.strengths}
                        </p>
                      </div>

                      {/* Weaknesses */}
                      <div className="p-3 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/30 rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold text-xs uppercase tracking-wider mb-1">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Weaknesses / Gaps</span>
                        </div>
                        <p className="text-slate-650 dark:text-slate-300 text-xs leading-relaxed">
                          {feedback.weaknesses}
                        </p>
                      </div>
                    </div>

                    {/* Suggested Answer */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-violet-600 dark:text-violet-400 font-semibold text-xs uppercase tracking-wider mb-1">
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Suggested Solution</span>
                      </div>
                      <p className="text-slate-650 dark:text-slate-300 text-xs leading-relaxed bg-white dark:bg-slate-850/20 p-3 rounded-xl border border-slate-200/60 dark:border-slate-750/30">
                        {feedback.suggested_answer}
                      </p>
                    </div>

                    {/* Improvement Tips */}
                    <div className="space-y-1">
                      <div className="text-slate-500 font-semibold text-xs uppercase tracking-wider mb-1">
                        Improvement Tips
                      </div>
                      <p className="text-slate-600 dark:text-slate-350 text-xs leading-relaxed">
                        {feedback.improvement_tips}
                      </p>
                    </div>

                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default InterviewReport;
