import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sun, Moon, LogOut, LayoutDashboard, FileText, History, Award, ShieldAlert, Menu, X, User, Gamepad, Palette } from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('theme') === 'dark' || 
    (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
  const [isOpen, setIsOpen] = useState(false);
  const [colorTheme, setColorTheme] = useState(localStorage.getItem('color-theme') || 'violet');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  const themesList = [
    { id: 'violet', name: 'Violet 🔮', class: 'bg-violet-500' },
    { id: 'emerald', name: 'Emerald 💚', class: 'bg-emerald-500' },
    { id: 'blue', name: 'Sapphire 💙', class: 'bg-blue-500' },
    { id: 'rose', name: 'Rose 🌹', class: 'bg-rose-500' }
  ];

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const classes = ['theme-violet', 'theme-emerald', 'theme-blue', 'theme-rose'];
    classes.forEach(c => {
      document.documentElement.classList.remove(c);
      document.body.classList.remove(c);
    });
    
    const selectedClass = `theme-${colorTheme}`;
    document.documentElement.classList.add(selectedClass);
    document.body.classList.add(selectedClass);
    localStorage.setItem('color-theme', colorTheme);
  }, [colorTheme]);

  const toggleDarkMode = () => setDarkMode(!darkMode);
  const toggleMenu = () => setIsOpen(!isOpen);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const linkClass = (path) => `
    flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
    ${isActive(path) 
      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20' 
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
    }
  `;

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-violet-600 dark:text-violet-400">
              <Award className="h-6 w-6 text-violet-600 dark:text-violet-400 animate-pulse" />
              <span>TalentGlow</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className={linkClass('/dashboard')}>
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                <Link to="/setup" className={linkClass('/setup')}>
                  <Award className="h-4 w-4" />
                  <span>Practice Interview</span>
                </Link>
                <Link to="/resume" className={linkClass('/resume')}>
                  <FileText className="h-4 w-4" />
                  <span>Resume Analyzer</span>
                </Link>
                <Link to="/history" className={linkClass('/history')}>
                  <History className="h-4 w-4" />
                  <span>History</span>
                </Link>
                <Link to="/debug-arena" className={linkClass('/debug-arena')}>
                  <Gamepad className="h-4 w-4" />
                  <span>Debug Arena</span>
                </Link>
                {isAdmin && (
                  <Link to="/admin" className={linkClass('/admin')}>
                    <ShieldAlert className="h-4 w-4 text-amber-500" />
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">Admin Panel</span>
                  </Link>
                )}
                
                {/* User tag & logout */}
                <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-2" />
                
                <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 font-semibold">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="hidden lg:inline max-w-[120px] truncate font-medium">{user?.name}</span>
                </div>

                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all duration-200"
                  title="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600">
                  Login
                </Link>
                <Link to="/register" className="px-4 py-2 text-sm font-medium text-white bg-violet-600 rounded-lg shadow hover:bg-violet-700 transition duration-150">
                  Sign Up
                </Link>
              </>
            )}

            {/* Color Theme Selector */}
            <div className="relative">
              <button 
                onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition duration-150 flex items-center justify-center cursor-pointer"
                title="Select Color Theme"
              >
                <Palette className="h-5 w-5 text-slate-600 dark:text-slate-400" />
              </button>
              
              {themeMenuOpen && (
                <div className="absolute right-0 mt-2 w-32 glass-panel rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-fade-in bg-white dark:bg-slate-900">
                  {themesList.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setColorTheme(t.id);
                        setThemeMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-350 flex items-center gap-2"
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${t.class}`} />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button 
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition duration-150"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-700" />}
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button 
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-700" />}
            </button>
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-slate-500 hover:text-violet-600 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden glass-panel border-t px-2 pt-2 pb-3 space-y-1 sm:px-3">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <LayoutDashboard className="h-5 w-5" />
                <span>Dashboard</span>
              </Link>
              <Link to="/setup" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <Award className="h-5 w-5" />
                <span>Practice Interview</span>
              </Link>
              <Link to="/resume" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <FileText className="h-5 w-5" />
                <span>Resume Analyzer</span>
              </Link>
              <Link to="/history" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <History className="h-5 w-5" />
                <span>History</span>
              </Link>
              <Link to="/debug-arena" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <Gamepad className="h-5 w-5" />
                <span>Debug Arena</span>
              </Link>
              {isAdmin && (
                <Link to="/admin" onClick={toggleMenu} className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-semibold text-amber-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <ShieldAlert className="h-5 w-5" />
                  <span>Admin Panel</span>
                </Link>
              )}
              
              <div className="border-t border-slate-200 dark:border-slate-800 my-2 pt-2" />

              {/* Mobile Theme Selector */}
              <div className="px-3 py-2">
                <span className="text-xs font-bold text-slate-450 dark:text-slate-555 uppercase tracking-wide block mb-2">App Theme</span>
                <div className="flex gap-3">
                  {themesList.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setColorTheme(t.id)}
                      className={`h-8 w-8 rounded-full border-2 transition cursor-pointer ${t.class} ${
                        colorTheme === t.id ? 'border-slate-800 dark:border-white scale-110 shadow-md' : 'border-transparent opacity-75'
                      }`}
                      title={t.name}
                    />
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 my-2 pt-2" />
              
              <div className="flex items-center gap-3 px-3 py-2">
                <User className="h-5 w-5 text-slate-500" />
                <span className="text-base font-medium text-slate-700 dark:text-slate-200">{user?.name}</span>
              </div>
              <button 
                onClick={handleLogout} 
                className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={toggleMenu} className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                Login
              </Link>
              <Link to="/register" onClick={toggleMenu} className="block px-3 py-2 rounded-md text-base font-medium text-white bg-violet-600 hover:bg-violet-700 text-center">
                Sign Up
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
