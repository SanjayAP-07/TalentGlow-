import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import InterviewSetup from './pages/InterviewSetup';
import MockInterview from './pages/MockInterview';
import InterviewReport from './pages/InterviewReport';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import History from './pages/History';
import AdminDashboard from './pages/AdminDashboard';
import DebugArena from './pages/DebugArena';
import './App.css';

// Guard for standard logged in users
const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20 min-h-[60vh]">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Loading session context...</p>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Guard for administrators
const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-20 min-h-[60vh]">
        <div className="h-10 w-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-slate-500 dark:text-slate-400">Verifying administrative access...</p>
      </div>
    );
  }
  
  return isAuthenticated && isAdmin ? children : <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-350">
          <Navbar />
          <main className="flex-1 flex flex-col">
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              {/* Private Routes */}
              <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/setup" element={<PrivateRoute><InterviewSetup /></PrivateRoute>} />
              <Route path="/interview/:id" element={<PrivateRoute><MockInterview /></PrivateRoute>} />
              <Route path="/results/:id" element={<PrivateRoute><InterviewReport /></PrivateRoute>} />
              <Route path="/resume" element={<PrivateRoute><ResumeAnalyzer /></PrivateRoute>} />
              <Route path="/history" element={<PrivateRoute><History /></PrivateRoute>} />
              <Route path="/debug-arena" element={<PrivateRoute><DebugArena /></PrivateRoute>} />
              
              {/* Admin Routes */}
              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              
              {/* Fallback redirection */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
