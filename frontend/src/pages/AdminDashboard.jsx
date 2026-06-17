import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, ClipboardList, TrendingUp, PlusCircle, Trash2, 
  Activity, ShieldAlert, Sparkles, MessageSquarePlus, BookOpen 
} from 'lucide-react';

const AdminDashboard = () => {
  const { token, API_URL } = useAuth();

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [domains, setDomains] = useState([]);
  
  // Tab states: 'users', 'questions', 'activity'
  const [activeTab, setActiveTab] = useState('users');
  
  // Question form states
  const [qDomain, setQDomain] = useState('');
  const [qDifficulty, setQDifficulty] = useState('beginner');
  const [qText, setQText] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [submittingQ, setSubmittingQ] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Users
      const usersRes = await fetch(`${API_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // 2. Fetch Stats
      const statsRes = await fetch(`${API_URL}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      // 3. Fetch Domains
      const domainsRes = await fetch(`${API_URL}/domains`);

      if (usersRes.ok && statsRes.ok && domainsRes.ok) {
        const usersData = await usersRes.json();
        const statsData = await statsRes.json();
        const domainsData = await domainsRes.json();

        setUsers(usersData);
        setStats(statsData);
        setDomains(domainsData);
        if (domainsData.length > 0) {
          setQDomain(domainsData[0].id);
        }
      } else {
        setError('Unauthorized or error fetching admin console logs.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure loading admin dashboards.');
    } finally {
      setLoading(false);
    }
  };

  // Delete User
  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user "${userName}"? This will delete all their interview history and resumes.`)) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      
      if (res.ok) {
        alert(result.message);
        // Refresh list
        fetchAdminData();
      } else {
        alert(result.message || 'Could not delete user.');
      }
    } catch (err) {
      console.error(err);
      alert('Delete request failed.');
    }
  };

  // Add Question
  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!qText.trim() || !qDomain) {
      setError('Please type a question and select a domain.');
      return;
    }

    setSubmittingQ(true);
    setSuccessMsg('');
    setError('');

    try {
      const res = await fetch(`${API_URL}/admin/questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          domain_id: parseInt(qDomain),
          difficulty: qDifficulty,
          question: qText
        })
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || 'Failed to insert question.');
      }

      setSuccessMsg('Question added successfully to the local database!');
      setQText('');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Could not add question.');
    } finally {
      setSubmittingQ(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Loading admin terminal stats...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
      {/* Alert Header */}
      <div className="flex items-center gap-3 border border-amber-500/30 bg-amber-500/10 p-4 rounded-2xl mb-8">
        <ShieldAlert className="h-6 w-6 text-amber-500 animate-bounce" />
        <div>
          <h2 className="font-bold text-sm text-slate-800 dark:text-white">Admin Control Mode</h2>
          <p className="text-xs text-slate-450 mt-0.5">
            Manage student databases, monitor system-wide AI metrics, and add manual practice questions.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow flex items-center gap-4">
            <div className="p-3 bg-violet-100 dark:bg-violet-900/40 rounded-xl text-violet-600 dark:text-violet-400">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase">Total Users</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{stats.total_users}</p>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow flex items-center gap-4">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl text-indigo-600 dark:text-indigo-400">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase">Total Interviews</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{stats.total_interviews}</p>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow flex items-center gap-4">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase">System Avg Score</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{stats.avg_score} <span className="text-xs text-slate-400">/10</span></p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-250 dark:border-slate-800 mb-6 gap-2">
        {[
          { id: 'users', label: 'User Directory', icon: <Users className="h-4 w-4" /> },
          { id: 'questions', label: 'Create Questions', icon: <MessageSquarePlus className="h-4 w-4" /> },
          { id: 'activity', label: 'Activity Logs', icon: <Activity className="h-4 w-4" /> }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setError('');
              setSuccessMsg('');
            }}
            className={`flex items-center gap-2 px-4 py-3 border-b-2 font-semibold text-sm transition-all duration-200 -mb-[2px] ${
              activeTab === tab.id
                ? 'border-violet-600 text-violet-600 dark:text-violet-400'
                : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-650'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tabs Content */}
      <div className="space-y-6">
        {error && (
          <div className="p-4 bg-rose-50 text-rose-600 text-sm rounded-xl border border-rose-100">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-4 bg-emerald-50 text-emerald-600 text-sm rounded-xl border border-emerald-100">
            {successMsg}
          </div>
        )}

        {/* Tab 1: User directory */}
        {activeTab === 'users' && (
          <div className="glass-panel rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-550 dark:text-slate-400 text-xs uppercase font-bold">
                <tr>
                  <th scope="col" className="px-6 py-3">Name</th>
                  <th scope="col" className="px-6 py-3">Email</th>
                  <th scope="col" className="px-6 py-3">Role</th>
                  <th scope="col" className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/10 transition">
                    <td className="px-6 py-4 font-semibold text-slate-850 dark:text-white">{u.name}</td>
                    <td className="px-6 py-4">{u.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === 'admin' 
                          ? 'bg-amber-100 dark:bg-amber-950/20 text-amber-600' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.role !== 'admin' ? (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-2 rounded-xl transition"
                          title="Delete User"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 pr-2 italic">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Create Questions */}
        {activeTab === 'questions' && (
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow max-w-xl">
            <h3 className="text-base font-bold text-slate-850 dark:text-white mb-4 flex items-center gap-1.5">
              <BookOpen className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <span>Insert Practice Question</span>
            </h3>

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase mb-1">Domain</label>
                  <select
                    value={qDomain}
                    onChange={(e) => setQDomain(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-505 text-sm"
                  >
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>{d.domain_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase mb-1">Difficulty</label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-505 text-sm font-semibold capitalize"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-450 uppercase mb-1">Question Content</label>
                <textarea
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  required
                  rows="4"
                  placeholder="Type the coding question, concept explanation, or HR query here..."
                  className="block w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/30 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-505 text-sm resize-none shadow-inner"
                />
              </div>

              <button
                type="submit"
                disabled={submittingQ}
                className="w-full flex justify-center py-2.5 px-4 bg-violet-600 hover:bg-violet-750 text-white font-bold rounded-xl text-sm transition shadow disabled:opacity-50"
              >
                {submittingQ ? 'Seeding...' : 'Save Question to Database'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: System activity logs */}
        {activeTab === 'activity' && (
          <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow">
            <h3 className="text-base font-bold text-slate-850 dark:text-white mb-4 flex items-center gap-1.5">
              <Activity className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Platform Practice Audits</span>
            </h3>

            {stats?.recent_activity?.length === 0 ? (
              <p className="text-sm text-slate-450 italic">No interview logs recorded across the platform yet.</p>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {stats?.recent_activity?.map((act) => (
                  <div key={act.id} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-900/20 border border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-850 dark:text-white">
                        {act.user_name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Domain: <strong className="text-slate-600 dark:text-slate-300">{act.domain_name}</strong> • Date: {act.date}
                      </p>
                    </div>
                    <span className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                      act.score >= 7.5 ? 'bg-emerald-50 text-emerald-600' :
                      act.score >= 5.0 ? 'bg-violet-50 text-violet-600' :
                      'bg-rose-50 text-rose-600'
                    }`}>
                      Score: {act.score} / 10
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;
