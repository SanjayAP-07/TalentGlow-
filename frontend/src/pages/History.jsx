import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, ChevronRight, ClipboardList, RefreshCw, Zap } from 'lucide-react';

const History = () => {
  const { token, API_URL } = useAuth();
  const navigate = useNavigate();

  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHistory();
  }, [token]);

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/history`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
      } else {
        setError('Failed to fetch interview history logs.');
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
        <p className="mt-4 text-slate-500 dark:text-slate-400">Retrieving your practice history...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Interview History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review past scores, questions asked, and AI improvement critiques.
          </p>
        </div>
        
        <Link 
          to="/setup"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 text-white font-semibold rounded-xl text-sm hover:bg-violet-750 transition"
        >
          <Zap className="h-4 w-4" />
          <span>New Session</span>
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-600 text-sm rounded-xl border border-rose-200 mb-6">
          {error}
        </div>
      )}

      {historyList.length === 0 ? (
        <div className="h-96 flex flex-col justify-center items-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center p-6 bg-white dark:bg-slate-900/10">
          <ClipboardList className="h-16 w-16 text-slate-300 dark:text-slate-700 mb-4" />
          <h3 className="text-xl font-bold text-slate-700 dark:text-slate-350">No interviews recorded</h3>
          <p className="text-sm text-slate-400 mt-2 max-w-sm">
            It looks like you haven't taken any mock interview sessions yet. Ready to start practicing?
          </p>
          <Link 
            to="/setup" 
            className="mt-6 px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl transition shadow"
          >
            Start First Session
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {historyList.map((item) => {
            let scoreColor = 'bg-rose-50 text-rose-600 dark:bg-rose-950/20';
            if (item.score >= 7.5) {
              scoreColor = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20';
            } else if (item.score >= 5.0) {
              scoreColor = 'bg-violet-50 text-violet-600 dark:bg-violet-950/20';
            }

            return (
              <Link 
                key={item.id}
                to={`/results/${item.id}`}
                className="block glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 hover:border-violet-300 dark:hover:border-slate-700 shadow-sm hover:shadow-md transition duration-200 group"
              >
                <div className="flex justify-between items-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-violet-100 dark:bg-violet-900/30 rounded-xl text-violet-600 dark:text-violet-400 group-hover:scale-105 transition duration-200">
                      <ClipboardList className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-850 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition">
                        {item.domain_name}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{new Date(item.date).toLocaleDateString()}</span>
                        </span>
                        <span>•</span>
                        <span>ID: #{item.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block font-medium">AI Score</span>
                      <span className={`inline-block font-extrabold text-sm px-2.5 py-0.5 rounded-lg mt-0.5 ${scoreColor}`}>
                        {item.score} / 10
                      </span>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-400 group-hover:translate-x-1 transition duration-200" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default History;
