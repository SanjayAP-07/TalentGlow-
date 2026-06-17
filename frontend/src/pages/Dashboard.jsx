import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Award, Calendar, ChevronRight, ClipboardList, TrendingUp, Zap, HelpCircle, Gamepad } from 'lucide-react';

const RadarChart = ({ skills }) => {
  const numSkills = skills.length;
  
  if (numSkills === 0) return null;

  if (numSkills < 3) {
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-slate-50/40 dark:bg-slate-900/10 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm max-w-sm mx-auto">
        <h4 className="text-[11px] font-bold text-slate-450 dark:text-slate-500 mb-4 uppercase tracking-wider">Skill Progress Gauge</h4>
        <div className="relative h-44 w-44 flex items-center justify-center">
          {skills.map((skill, index) => {
            const radius = 35 + index * 20;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (circumference * (skill.score || 0)) / 10;
            const colors = [
              'stroke-violet-600 dark:stroke-violet-500',
              'stroke-emerald-500 dark:stroke-emerald-400',
              'stroke-amber-500 dark:stroke-amber-400'
            ];
            const colorClass = colors[index % colors.length];

            return (
              <svg key={index} className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle 
                  cx="88" cy="88" r={radius} 
                  className="stroke-slate-150 dark:stroke-slate-800/80" 
                  strokeWidth="7" 
                  fill="transparent" 
                />
                <circle 
                  cx="88" cy="88" r={radius} 
                  className={colorClass} 
                  strokeWidth="7" 
                  fill="transparent" 
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
            );
          })}
          <div className="text-center z-10">
            <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Average</span>
            <span className="text-3xl font-extrabold text-slate-850 dark:text-white">
              {(skills.reduce((acc, curr) => acc + curr.score, 0) / skills.length).toFixed(1)}
            </span>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-6 justify-center text-xs">
          {skills.map((skill, index) => {
            const dotColors = ['bg-violet-600', 'bg-emerald-500', 'bg-amber-500'];
            return (
              <div key={index} className="flex items-center gap-1.5 font-medium text-slate-650 dark:text-slate-350">
                <span className={`h-2 w-2 rounded-full ${dotColors[index % dotColors.length]}`} />
                <span>{skill.domain}: {skill.score}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const size = 300;
  const center = size / 2;
  const radius = center - 50;

  const points = skills.map((skill, i) => {
    const angle = (i * 2 * Math.PI) / numSkills - Math.PI / 2;
    const value = skill.score || 0;
    const r = (value / 10) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, label: skill.domain, score: value, angle };
  });

  const polygonPath = points.map(p => `${p.x},${p.y}`).join(' ');

  const levels = [2, 4, 6, 8, 10];
  const gridPolygons = levels.map(level => {
    return skills.map((_, i) => {
      const angle = (i * 2 * Math.PI) / numSkills - Math.PI / 2;
      const r = (level / 10) * radius;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      return `${x},${y}`;
    }).join(' ');
  });

  return (
    <div className="flex flex-col items-center justify-center p-2">
      <svg width={size} height={size} className="overflow-visible select-none">
        <defs>
          <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgb(139, 92, 246)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="rgb(99, 102, 241)" stopOpacity="0.4" />
          </radialGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {gridPolygons.map((poly, idx) => (
          <polygon 
            key={idx}
            points={poly}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800/60"
            strokeWidth="1"
            strokeDasharray={idx < 4 ? "3 3" : "none"}
          />
        ))}

        {skills.map((_, i) => {
          const angle = (i * 2 * Math.PI) / numSkills - Math.PI / 2;
          const x = center + radius * Math.cos(angle);
          const y = center + radius * Math.sin(angle);
          return (
            <line 
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              className="stroke-slate-200 dark:stroke-slate-800/60"
              strokeWidth="1"
            />
          );
        })}

        {levels.map((level, idx) => {
          const angle = -Math.PI / 2;
          const r = (level / 10) * radius;
          const y = center + r * Math.sin(angle);
          return (
            <text 
              key={idx}
              x={center + 5}
              y={y + 3}
              className="text-[9px] font-bold fill-slate-400 dark:fill-slate-500 font-mono"
            >
              {level}
            </text>
          );
        })}

        {polygonPath && (
          <polygon 
            points={polygonPath}
            fill="url(#radarGrad)"
            className="stroke-violet-500 dark:stroke-violet-400"
            strokeWidth="2.5"
            filter="url(#glow)"
          />
        )}

        {points.map((pt, i) => (
          <g key={i} className="group cursor-pointer">
            <circle 
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              className="fill-violet-600 dark:fill-violet-400 stroke-white dark:stroke-slate-900 transition-all duration-200 hover:scale-150"
              strokeWidth="1.5"
            />
            <circle 
              cx={pt.x}
              cy={pt.y}
              r="10"
              fill="transparent"
              className="peer"
            />
            <g className="opacity-0 peer-hover:opacity-100 pointer-events-none transition-opacity duration-200">
              <rect 
                x={pt.x - 30}
                y={pt.y - 28}
                width="60"
                height="18"
                rx="5"
                className="fill-slate-900/90 dark:fill-slate-100/90"
              />
              <text 
                x={pt.x}
                y={pt.y - 16}
                textAnchor="middle"
                className="text-[9px] font-bold fill-white dark:fill-slate-900"
              >
                Score: {pt.score}
              </text>
            </g>
          </g>
        ))}

        {points.map((pt, i) => {
          const x = center + (radius + 18) * Math.cos(pt.angle);
          const y = center + (radius + 10) * Math.sin(pt.angle);
          const textAnchor = Math.abs(x - center) < 10 ? 'middle' : x < center ? 'end' : 'start';

          return (
            <text 
              key={i}
              x={x}
              y={y + 3}
              textAnchor={textAnchor}
              className="text-[10px] font-bold fill-slate-700 dark:fill-slate-350 tracking-tight"
            >
              {pt.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

const TrendChart = ({ history }) => {
  if (!history || history.length === 0) return null;

  const chronological = [...history].reverse();

  const width = 500;
  const height = 180;
  const paddingX = 40;
  const paddingY = 25;

  const points = chronological.map((item, idx) => {
    const x = paddingX + (idx / (chronological.length - 1 || 1)) * (width - 2 * paddingX);
    const score = item.score || 0;
    const y = height - paddingY - (score / 10) * (height - 2 * paddingY);
    return { x, y, score, date: item.date, domain: item.domain_name };
  });

  let pathD = '';
  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i+1];
      const cpX1 = p0.x + (p1.x - p0.x) / 3;
      const cpY1 = p0.y;
      const cpX2 = p0.x + (2 * (p1.x - p0.x)) / 3;
      const cpY2 = p1.y;
      pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }
  }

  const areaD = pathD ? `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z` : '';

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[440px] p-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
          <defs>
            <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgb(99, 102, 241)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="rgb(139, 92, 246)" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(99, 102, 241)" />
              <stop offset="50%" stopColor="rgb(139, 92, 246)" />
              <stop offset="100%" stopColor="rgb(236, 72, 153)" />
            </linearGradient>
            <filter id="curveGlow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {[0, 2.5, 5.0, 7.5, 10].map((score, idx) => {
            const y = height - paddingY - (score / 10) * (height - 2 * paddingY);
            return (
              <g key={idx}>
                <line 
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  className="stroke-slate-100 dark:stroke-slate-800/40"
                  strokeWidth="1"
                />
                <text 
                  x={paddingX - 10}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[9px] font-bold fill-slate-400 dark:fill-slate-500 font-mono"
                >
                  {score.toFixed(1)}
                </text>
              </g>
            );
          })}

          {areaD && (
            <path d={areaD} fill="url(#areaGrad)" />
          )}

          {pathD && (
            <path 
              d={pathD} 
              fill="none" 
              stroke="url(#lineGrad)" 
              strokeWidth="2.5" 
              strokeLinecap="round"
              filter="url(#curveGlow)"
            />
          )}

          {points.map((pt, i) => (
            <g key={i} className="group cursor-pointer">
              <circle 
                cx={pt.x}
                cy={pt.y}
                r="5.5"
                className="fill-violet-600 dark:fill-violet-400 stroke-white dark:stroke-slate-900 transition-all duration-200 hover:scale-150"
                strokeWidth="1.5"
              />
              <circle 
                cx={pt.x}
                cy={pt.y}
                r="12"
                fill="transparent"
                className="peer"
              />
              
              <g className="opacity-0 peer-hover:opacity-100 pointer-events-none transition-opacity duration-200">
                <rect 
                  x={pt.x - 50}
                  y={pt.y - 44}
                  width="100"
                  height="32"
                  rx="6"
                  className="fill-slate-900/95 dark:fill-slate-100/95 shadow-lg"
                />
                <text 
                  x={pt.x}
                  y={pt.y - 32}
                  textAnchor="middle"
                  className="text-[8px] font-bold fill-slate-400 dark:fill-slate-500 truncate"
                >
                  {pt.domain}
                </text>
                <text 
                  x={pt.x}
                  y={pt.y - 20}
                  textAnchor="middle"
                  className="text-[9px] font-extrabold fill-violet-400 dark:fill-violet-600"
                >
                  Score: {pt.score}/10
                </text>
              </g>
              
              <text 
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                className="text-[9px] fill-slate-400 dark:fill-slate-500 font-bold font-mono"
              >
                {new Date(pt.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const { token, API_URL } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_URL}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const result = await res.json();
        setData(result);
      } else {
        setError('Failed to fetch dashboard statistics.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Loading your profile dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20 px-4">
        <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200">
          {error}
        </div>
        <button onClick={fetchDashboardData} className="mt-4 px-4 py-2 bg-violet-600 text-white rounded-xl">
          Retry
        </button>
      </div>
    );
  }

  const { stats, user } = data;
  const hasInterviews = stats.total_interviews > 0;

  // Custom SVG Chart calculations
  const maxScore = 10;
  const progressList = stats.skill_progress || [];

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header Banner */}
      <div className="relative glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200/50 dark:border-slate-800/50 shadow-xl overflow-hidden mb-8">
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-violet-600/10 rounded-full blur-2xl" />
        <div className="relative z-10 sm:flex sm:justify-between sm:items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white m-0 tracking-tight">
              Welcome back, {user?.name}!
            </h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Track your preparation analytics and improve your interview skills with AI evaluations.
            </p>
          </div>
          <div className="mt-4 sm:mt-0">
            <Link 
              to="/setup" 
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 text-white font-semibold shadow-md shadow-violet-500/25 hover:bg-violet-700 transition"
            >
              <Zap className="h-4 w-4" />
              <span>Start Mock Interview</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        {/* Total Interviews */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md flex items-center gap-4">
          <div className="p-4 bg-violet-100 dark:bg-violet-900/40 rounded-xl text-violet-600 dark:text-violet-400">
            <ClipboardList className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Interviews Attended</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total_interviews}</p>
          </div>
        </div>

        {/* Average Score */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md flex items-center gap-4">
          <div className="p-4 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Average AI Score</p>
            <div className="flex items-baseline gap-1 mt-1">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.avg_score}</p>
              <span className="text-xs text-slate-400">/10</span>
            </div>
          </div>
        </div>

        {/* Best Score */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md flex items-center gap-4">
          <div className="p-4 bg-amber-100 dark:bg-amber-900/40 rounded-xl text-amber-600 dark:text-amber-400">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Best Performance</p>
            <div className="flex items-baseline gap-1 mt-1">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.best_score}</p>
              <span className="text-xs text-slate-400">/10</span>
            </div>
          </div>
        </div>
      </div>

      {/* Debug Arena Alert/Banner */}
      <div className="relative glass-panel rounded-2xl p-4 sm:p-5 border border-violet-100 dark:border-violet-900/40 bg-gradient-to-r from-violet-500/5 to-indigo-500/5 dark:from-violet-950/10 dark:to-indigo-950/10 shadow-md flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-violet-100 dark:bg-violet-900/50 rounded-xl text-violet-600 dark:text-violet-400">
            <Gamepad className="h-5 w-5 animate-pulse-slow" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Bored or anxious about your upcoming mock interview?</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Test your debugging skills in our Debug Arena and build your streak! 🎮</p>
          </div>
        </div>
        <Link 
          to="/debug-arena" 
          className="w-full sm:w-auto text-center px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800 font-semibold rounded-xl text-xs shadow-sm transition"
        >
          Enter Debug Arena
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Skill Progress Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Domain-wise Performance</h3>
          
          {!hasInterviews ? (
            <div className="h-64 flex flex-col justify-center items-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <HelpCircle className="h-10 w-10 text-slate-400" />
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-3">No evaluations yet. Start practicing to generate stats!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Custom SVG Radar/Spider Chart */}
              <div>
                <RadarChart skills={progressList} />
              </div>
              
              {/* Detailed linear progress bars */}
              <div className="space-y-4">
                {progressList.map((skill, index) => {
                  const percentage = (skill.score / maxScore) * 100;
                  
                  let colorClass = 'bg-rose-500';
                  if (skill.score >= 7.5) {
                    colorClass = 'bg-emerald-500';
                  } else if (skill.score >= 5.0) {
                    colorClass = 'bg-violet-500';
                  }

                  return (
                    <div key={index} className="space-y-1.5">
                      <div className="flex justify-between items-center text-sm font-medium">
                        <span className="text-slate-700 dark:text-slate-350">{skill.domain}</span>
                        <span className="text-slate-900 dark:text-white font-bold">{skill.score}/10</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800/50 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${colorClass} rounded-full transition-all duration-1000`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                
                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/50 flex justify-between text-[10px] font-bold text-slate-450">
                  <span>0.0 (Poor)</span>
                  <span>5.0 (Moderate)</span>
                  <span>7.5 (Good)</span>
                  <span>10.0 (Expert)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* History Log */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recent Interviews</h3>
            {hasInterviews && (
              <Link to="/history" className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">
                View All
              </Link>
            )}
          </div>

          {!hasInterviews ? (
            <div className="h-64 flex flex-col justify-center items-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center p-4">
              <ClipboardList className="h-8 w-8 text-slate-400 mb-2" />
              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">No mock sessions completed</h4>
              <p className="text-xs text-slate-400 mt-1">Take your first interview to get scored feedback reports.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
              {stats.recent_history.map((interview) => (
                <Link 
                  key={interview.id} 
                  to={`/results/${interview.id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-violet-100 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 group-hover:scale-105 transition duration-200">
                      <Zap className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-850 dark:text-slate-200 truncate max-w-[120px]">
                        {interview.domain_name}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-slate-450 dark:text-slate-400 mt-0.5">
                        <Calendar className="h-3 w-3" />
                        <span>{interview.date}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold px-2 py-0.5 rounded-lg ${
                      interview.score >= 7.5 ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600' :
                      interview.score >= 5.0 ? 'bg-violet-50 dark:bg-violet-950/20 text-violet-600' :
                      'bg-rose-50 dark:bg-rose-950/20 text-rose-600'
                    }`}>
                      {interview.score}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-450 dark:text-slate-500 group-hover:translate-x-0.5 transition duration-200" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Score Trend Line Chart */}
      {hasInterviews && stats.recent_history.length > 1 && (
        <div className="mt-8 glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-md">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Score Progression Trend</h3>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            Tracking your performance scores chronologically over the latest mock interview sessions.
          </p>
          <TrendChart history={stats.recent_history} />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
