import React, { useState, useEffect } from 'react';
import { 
  Lock, Unlock, BookOpen, Crown, LogOut, Search, Award, Flame, 
  AlertTriangle, CheckCircle2, Upload, PlayCircle, FileText, Send, 
  ChevronRight, GraduationCap, User, Calendar, Building2, Sparkles, 
  RefreshCw, BookMarked, HelpCircle, X, ShieldCheck, MessageCircle
} from 'lucide-react';
import ReceiptUploadModal from './ReceiptUploadModal.jsx';
import ChapterDetail from './ChapterDetail.jsx';
import QuizView from './QuizView.jsx';
import StudyDashboard from './StudyDashboard.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import ChapterHubModal from './ChapterHubModal.jsx';
import FloatingAITutor from './FloatingAITutor.jsx';
import ProductionDashboard from './ProductionDashboard.jsx';
import SignupView from './SignupView.jsx';

const API_BASE = 'http://127.0.0.1:8000';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [user, setUser] = useState(null);
  const [userProgress, setUserProgress] = useState(null);
  const [view, setView] = useState('dashboard'); // 'dashboard', 'subject', 'lesson', 'quiz', 'admin', 'ai-lab'
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [activeChapterId, setActiveChapterId] = useState(null);
  
  // Onboarding registration state hooks
  const [regFullName, setRegFullName] = useState('');
  const [regGradeTier, setRegGradeTier] = useState('Grade 12 Prep');
  const [regDiscovery, setRegDiscovery] = useState([]);
  const [regGender, setRegGender] = useState('Other');
  const [regTelegramHandle, setRegTelegramHandle] = useState('');
  const [referredByCode, setReferredByCode] = useState(() => localStorage.getItem('referred_by_code') || '');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem('referred_by_code', ref);
      setReferredByCode(ref);
      // Log referral link click
      fetch(`${API_BASE}/api/referral/click/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ referral_code: ref })
      }).catch(err => console.error('Error logging referral click:', err));
    }
  }, []);

  // Chapter Hub Modal toggle
  const [showChapterHub, setShowChapterHub] = useState(false);

  // App-wide loading & error notifications
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // API state storage
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState({ status: 'NONE' });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentChapter, setPaymentChapter] = useState(null);

  // Authentication Switch
  const [authMode, setAuthMode] = useState('login');

  // Trigger Toast Notification
  const triggerToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Header options for fetch
  const getAuthHeaders = () => ({
    'Authorization': `Token ${token}`
  });

  // Fetch initial profile & subjects if logged in
  useEffect(() => {
    if (token) {
      fetchUserProfile();
      fetchSubjects();
      fetchPaymentRequestStatus();
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/profile/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setUser(data.user);
        setUserProgress({
          xp: data.xp,
          level: data.level,
          streak: data.streak
        });
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error("Profile fetch error", err);
    }
  };

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/subjects/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setSubjects(data);
      }
    } catch (err) {
      triggerToast("Failed to fetch subjects. Backend may be offline.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjectDetails = async (id) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/subjects/${id}/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setSelectedSubject(data);
        setView('subject');
      }
    } catch (err) {
      triggerToast("Error fetching course syllabus.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchChapterDetails = async (chapter) => {
    // If chapter is flagged locked in syllabus list, trigger payment modal immediately
    if (chapter.locked) {
      setPaymentChapter(chapter);
      setShowPaymentModal(true);
      return;
    }

    if (typeof chapter.id === 'string' && chapter.id.startsWith('mock-')) {
      setSelectedChapter(chapter);
      setActiveChapterId(chapter.id);
      setShowChapterHub(true);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/chapters/${chapter.id}/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      
      if (response.ok) {
        setSelectedChapter(data);
        setActiveChapterId(chapter.id);
        setShowChapterHub(true);
      } else if (response.status === 403) {
        // Double check lock status
        setPaymentChapter(chapter);
        setShowPaymentModal(true);
      } else {
        triggerToast("Access denied or chapter not found.", "error");
      }
    } catch (err) {
      triggerToast("Failed to load chapter content.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentRequestStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/transaction/status/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setPaymentStatus(data);
        // If payment approved and user was not VIP yet, refresh user to reflect VIP status
        if (data.status === 'APPROVED' && user && !user.is_vip) {
          fetchUserProfile();
        }
      }
    } catch (err) {
      console.error("Payment status check error", err);
    }
  };

  // Auth Operations
  const handleLogin = async (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const password = e.target.password.value;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('auth_token', data.token);
        setToken(data.token);
        triggerToast("Login successful! Welcome back.", "success");
        setView('dashboard');
      } else {
        triggerToast(data.error || "Invalid username or password.", "error");
      }
    } catch (err) {
      triggerToast("Cannot reach Django backend.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const email = e.target.email.value;
    const password = e.target.password.value;
    const age = parseInt(e.target.age.value);
    const schoolName = e.target.school_name.value;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/auth/register/manual/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username, 
          email, 
          password, 
          age, 
          school_name: schoolName,
          first_name: regFullName,
          grade_tier: regGradeTier,
          discovery_channels: regDiscovery,
          gender: regGender,
          referred_by_code: referredByCode,
          telegram_handle: regTelegramHandle
        })
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('auth_token', data.token);
        setToken(data.token);
        triggerToast("Registration completed successfully!", "success");
        setView('dashboard');
      } else {
        let errorMsg = "Registration failed.";
        if (typeof data === 'object') {
          errorMsg = Object.entries(data)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ');
        }
        triggerToast(errorMsg, "error");
      }
    } catch (err) {
      triggerToast("Cannot reach Django backend.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setToken(null);
    setUser(null);
    setUserProgress(null);
    setSubjects([]);
    setSelectedSubject(null);
    setSelectedChapter(null);
    setAuthMode('login');
    triggerToast("Logged out successfully.", "info");
  };

  // Submit Payment Request
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    const referenceNumber = e.target.reference_number.value;
    const amount = e.target.amount.value;
    const file = e.target.screenshot.files[0];

    if (!referenceNumber || !file) {
      triggerToast("Please enter reference number and upload screenshot.", "error");
      return;
    }

    const formData = new FormData();
    formData.append('reference_number', referenceNumber);
    formData.append('amount', amount);
    formData.append('screenshot', file);

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/transaction/upload/`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData
      });
      const data = await response.json();
      if (response.ok) {
        triggerToast("Transaction slip submitted! We will activate your chapters shortly.", "success");
        setShowPaymentModal(false);
        fetchPaymentRequestStatus();
      } else {
        triggerToast(data.error || "Submission failed. Please check files.", "error");
      }
    } catch (err) {
      triggerToast("Error uploading file to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (token && user && user.role === 'production') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 relative">
        {toast && (
          <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-2xl transition-all duration-300 animate-fade-in bg-indigo-500/10 border-indigo-500/25 text-indigo-400`}>
            <Sparkles className="w-5 h-5" />
            <span className="font-semibold text-sm">{toast.message}</span>
          </div>
        )}
        <ProductionDashboard token={token} onLogout={handleLogout} />
      </div>
    );
  }

  if (token && user && (user.is_staff || user.role === 'admin')) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 relative">
        {toast && (
          <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-2xl transition-all duration-300 animate-fade-in bg-indigo-500/10 border-indigo-500/25 text-indigo-400`}>
            <Sparkles className="w-5 h-5" />
            <span className="font-semibold text-sm">{toast.message}</span>
          </div>
        )}
        <AdminDashboard token={token} onLogout={handleLogout} />
      </div>
    );
  }

  // UI Components
  return (
    <div className="min-h-screen bg-[#0a0b10] text-[#f3f4f6] relative flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Glow Effects */}
      <div className="background-decor">
        <div className="circle circle-1"></div>
        <div className="circle circle-2"></div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-2xl transition-all duration-300 animate-fade-in ${
          toast.type === 'success' ? 'bg-[#10b981]/10 border-[#10b981]/25 text-[#10b981]' :
          toast.type === 'error' ? 'bg-red-500/10 border-red-500/25 text-red-500' :
          'bg-indigo-500/10 border-indigo-500/25 text-indigo-400'
        }`}>
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
          {toast.type === 'error' && <AlertTriangle className="w-5 h-5" />}
          {toast.type !== 'success' && toast.type !== 'error' && <Sparkles className="w-5 h-5" />}
          <span className="font-semibold text-sm">{toast.message}</span>
        </div>
      )}

      {/* Navigation Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1">
                Tutor<span className="text-indigo-400">Cross</span>
              </span>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Edtech Platform</p>
            </div>
          </div>

          {token && user && (
            <div className="flex items-center gap-6">
              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 border-r border-white/5 pr-4 mr-2">
                <button
                  onClick={() => setView('dashboard')}
                  className={`text-xs font-bold px-4 py-2 rounded-xl transition-all ${
                    view === 'dashboard' || view === 'subject' || view === 'lesson' || view === 'quiz'
                      ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Syllabus
                </button>
                <button
                  onClick={() => setView('ai-lab')}
                  className={`text-xs font-bold px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                    view === 'ai-lab'
                      ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Lab</span>
                </button>
                {user?.is_staff && (
                  <button
                    onClick={() => setView('admin')}
                    className={`text-xs font-bold px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                      view === 'admin'
                        ? 'bg-red-500/10 border border-red-500/20 text-red-400 shadow-sm'
                        : 'text-gray-400 hover:text-red-400'
                    }`}
                  >
                    <span>Admin Panel</span>
                  </button>
                )}
              </div>
              {/* Gamification Stats */}
              <div className="hidden md:flex items-center gap-4 text-xs font-semibold">
                {user.is_vip && (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">
                    <Crown className="w-3.5 h-3.5 fill-amber-400/20 animate-pulse" /> VIP Access
                  </span>
                )}
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                  <Sparkles className="w-3.5 h-3.5" /> Lvl {userProgress?.level}
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  {userProgress?.xp} XP
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400">
                  <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500/10" /> {userProgress?.streak}d Streak
                </span>
              </div>

              {/* Log Out */}
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/5 hover:border-red-500/20 bg-white/5 hover:bg-red-500/5 text-gray-300 hover:text-red-400 transition-all font-medium text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col justify-center">
        {!token ? (
          authMode === 'register' ? (
            <SignupView 
              referredByCode={referredByCode}
              onRegisterSuccess={(token, user) => {
                localStorage.setItem('auth_token', token);
                setToken(token);
                triggerToast("Welcome to TutorCross!", "success");
              }}
              onSwitchToLogin={() => setAuthMode('login')}
            />
          ) : (
            /* Authentication Card */
            <div className="max-w-md w-full mx-auto bg-black/40 border border-white/5 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden animate-fade-in">
              {/* Top Auth Mode Toggle */}
              <div className="flex bg-white/5 p-1.5 rounded-2xl mb-8">
                <button 
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 py-3 text-center rounded-xl font-bold text-sm transition-all ${
                    authMode === 'login' ? 'bg-[#4f46e5] text-white shadow-lg shadow-[#4f46e5]/20' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button 
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 py-3 text-center rounded-xl font-bold text-sm transition-all ${
                    authMode === 'register' ? 'bg-[#4f46e5] text-white shadow-lg shadow-[#4f46e5]/20' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-6">
                <h2 className="text-2xl font-bold text-white mb-2">Welcome Back!</h2>
                <p className="text-sm text-gray-400 mb-6">Enter your student credentials to log in.</p>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-400" /> Username
                  </label>
                  <input 
                    name="username" 
                    type="text" 
                    required 
                    placeholder="e.g. janesmith"
                    className="w-full bg-white/5 border border-white/5 focus:border-[#4f46e5] outline-none rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-650 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-indigo-400" /> Password
                  </label>
                  <input 
                    name="password" 
                    type="password" 
                    required 
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/5 focus:border-[#4f46e5] outline-none rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-650 transition-all"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:opacity-95 transition-all text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2 mt-4"
                >
                  {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><span>Sign In</span><ChevronRight className="w-4 h-4" /></>}
                </button>
              </form>
            </div>
          )
        ) : (
          /* Logged In Application Screens */
          <div className="space-y-8 animate-fade-in">
            {/* 1.5 AI Lab Diagnostics View */}
            {view === 'ai-lab' && (
              <StudyDashboard 
                getAuthHeaders={getAuthHeaders}
                triggerToast={triggerToast}
              />
            )}

            {/* 1.6 Admin Panel View */}
            {view === 'admin' && user?.is_staff && (
              <AdminDashboard 
                getAuthHeaders={getAuthHeaders}
                triggerToast={triggerToast}
              />
            )}

            {/* 1. Dashboard View */}
            {view === 'dashboard' && (
              <div className="space-y-8">
                {/* Search / Banner */}
                <div className="bg-black/30 border border-white/5 rounded-3xl p-8 backdrop-blur-md flex flex-col md:flex-row justify-between items-center gap-6">
                  <div className="space-y-2 text-center md:text-left">
                    <h1 className="text-3xl font-bold text-white tracking-tight">Explore Your Syllabus</h1>
                    <p className="text-gray-400 text-sm max-w-xl">Study Core Python programming, Django databases, and advanced SQL architectures with TutorCross.</p>
                  </div>
                  {/* Status Banner */}
                  {paymentStatus.status === 'PENDING' && (
                    <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl p-4 text-sm flex items-center gap-3 text-left">
                      <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></div>
                      <span>Your Payment reference <strong>{paymentStatus.details?.reference_number}</strong> is being verified.</span>
                    </div>
                  )}
                  {paymentStatus.status === 'APPROVED' && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl p-4 text-sm flex items-center gap-3 text-left">
                      <ShieldCheck className="w-5 h-5" />
                      <span>Payment verified! Locked Chapters are now open.</span>
                    </div>
                  )}
                </div>

                {/* Student Profile Info Panel */}
                {user && (
                  <div className="bg-black/20 border border-white/5 rounded-3xl p-6 backdrop-blur-md grid md:grid-cols-4 gap-6 text-xs text-left">
                    <div className="space-y-1 md:border-r md:border-white/5 pr-4">
                      <span className="text-gray-500 uppercase tracking-wider font-extrabold text-[10px]">Student Name</span>
                      <p className="text-sm font-bold text-white">{user.first_name || user.username}</p>
                    </div>
                    <div className="space-y-1 md:border-r md:border-white/5 pr-4">
                      <span className="text-gray-500 uppercase tracking-wider font-extrabold text-[10px]">Academic Details</span>
                      <p className="text-sm font-bold text-indigo-400">{user.grade_tier || 'Grade 12'} | {user.school_name || 'N/A'}</p>
                    </div>
                    <div className="space-y-1 md:border-r md:border-white/5 pr-4">
                      <span className="text-gray-500 uppercase tracking-wider font-extrabold text-[10px]">Discovery Channel</span>
                      <p className="text-sm font-bold text-gray-300">
                        {user.discovery_channels && user.discovery_channels.length > 0 
                          ? user.discovery_channels.join(', ') 
                          : 'None Selected'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-gray-500 uppercase tracking-wider font-extrabold text-[10px]">Account Tier</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {user.is_vip ? (
                          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-extrabold uppercase text-[9px]">
                            <Crown className="w-3 h-3 fill-amber-400/20" /> VIP Access
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-500/10 border border-gray-500/20 text-gray-400 font-extrabold uppercase text-[9px]">
                            Free Trial
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Referral Program Banner */}
                {user && (
                  <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 rounded-3xl p-6 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-4 text-left">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-yellow-400" />
                        <span>TutorCross Referral Program</span>
                      </h4>
                      <p className="text-xs text-gray-400 font-medium">Invite friends to unlock lessons! Share your code or referral link.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="bg-black/40 border border-white/5 rounded-xl px-3.5 py-2 flex items-center gap-2">
                        <span className="text-[10px] text-gray-500 uppercase font-extrabold">Code:</span>
                        <code className="text-xs font-bold text-white font-mono">{user.referral_code || 'TC-STUDENT'}</code>
                      </div>
                      <button
                        onClick={() => {
                          const refLink = `${window.location.origin}/?ref=${user.referral_code}`;
                          navigator.clipboard.writeText(refLink);
                          triggerToast("Referral link copied to clipboard!", "success");
                        }}
                        className="bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-indigo-500/10"
                      >
                        <span>Copy Invite Link</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Available Subjects Grid */}
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <BookMarked className="w-5 h-5 text-indigo-400" /> Recommended Subjects
                  </h2>
                  <div className="grid md:grid-cols-3 gap-6">
                    {subjects.map((subject) => (
                      <div 
                        key={subject.id} 
                        onClick={() => fetchSubjectDetails(subject.id)}
                        className="bg-black/20 hover:bg-black/40 border border-white/5 hover:border-indigo-500/30 rounded-2xl p-6 flex flex-col justify-between cursor-pointer transition-all duration-300 transform hover:-translate-y-1 shadow-lg shadow-black/10 group"
                      >
                        <div className="space-y-3">
                          <h3 className="font-bold text-lg text-white group-hover:text-indigo-400 transition-all">{subject.title}</h3>
                          <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">{subject.description}</p>
                        </div>
                        {/* Chapters Preview */}
                        <div className="border-t border-white/5 pt-4 mt-5 space-y-2.5">
                          <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold block mb-1">Chapters preview</span>
                          {subject.chapters?.slice(0, 3).map((chapter, i) => (
                            <div key={chapter.id} className="flex items-center justify-between text-xs text-gray-400">
                              <span className="truncate">{i+1}. {chapter.title}</span>
                              {chapter.locked ? (
                                <Lock className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5 text-indigo-500/50 flex-shrink-0" />
                              )}
                            </div>
                          ))}
                          {subject.chapters?.length > 3 && (
                            <p className="text-[10px] text-right italic text-indigo-400">+ {subject.chapters.length - 3} more units</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. Subject Syllabus View */}
            {view === 'subject' && selectedSubject && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="flex justify-between items-center">
                  <button 
                    onClick={() => setView('dashboard')}
                    className="text-xs text-gray-400 hover:text-white flex items-center gap-1.5 transition-all font-semibold"
                  >
                    &larr; Back to Dashboard
                  </button>
                </div>

                <div className="bg-black/30 border border-white/5 rounded-3xl p-8 backdrop-blur-md space-y-3">
                  <span className="text-xs text-indigo-400 font-bold uppercase tracking-wider">Subject Syllabus</span>
                  <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">{selectedSubject.title}</h1>
                  <p className="text-sm text-gray-400 leading-relaxed max-w-2xl">{selectedSubject.description}</p>
                </div>

                {/* Free Trial Status Banner */}
                {!user?.is_vip ? (
                  <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-3xl p-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-left">
                    <div className="space-y-1">
                      <p className="font-extrabold text-sm text-white flex items-center gap-1.5">
                        <AlertTriangle className="w-4.5 h-4.5 text-amber-400" />
                        <span>Free Trial Active</span>
                      </p>
                      <p className="text-gray-400">Chapter 1 is open to study. Chapters 2 and beyond are locked. Unlock the premium curriculum today!</p>
                    </div>
                    <button
                      onClick={() => {
                        setPaymentChapter({ order_number: 2 });
                        setShowPaymentModal(true);
                      }}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-black font-extrabold rounded-xl transition-all shadow-lg shadow-amber-500/10 flex-shrink-0"
                    >
                      Upgrade to VIP
                    </button>
                  </div>
                ) : (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-3xl p-6 flex items-center gap-3 text-xs text-left">
                    <Crown className="w-5 h-5 fill-emerald-400/20 animate-pulse text-emerald-400" />
                    <div>
                      <p className="font-extrabold text-white">VIP Access Active & Verified</p>
                      <p className="text-gray-400">Enjoy full access to all curriculum modules, socratic diagnostic labs, and dynamic quizzes.</p>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <h2 className="text-md font-bold text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-400" /> Syllabus Modules (Chapters 1 - 6)
                  </h2>
                  <div className="space-y-3">
                    {(() => {
                      // Pad chapters dynamically to exactly 6 units
                      const displayChapters = [...(selectedSubject.chapters || [])];
                      while (displayChapters.length < 6) {
                        const nextOrder = displayChapters.length + 1;
                        displayChapters.push({
                          id: `mock-${nextOrder}`,
                          title: nextOrder === 2 ? "Database Integration" 
                               : nextOrder === 3 ? "ORM Models & Relationships"
                               : nextOrder === 4 ? "Socratic Reasoning Agents"
                               : nextOrder === 5 ? "Gating & Access Controls"
                               : "Production Configurations",
                          order_number: nextOrder,
                          locked: !user?.is_vip,
                          content: "<p>Mock lesson content details for this chapter. Learn math, logic structures, and python code.</p>",
                          video_url: null
                        });
                      }

                      return displayChapters.map((chapter) => (
                        <div 
                          key={chapter.id}
                          onClick={() => fetchChapterDetails(chapter)}
                          className={`border rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer transition-all duration-300 ${
                            chapter.locked 
                              ? 'bg-black/10 hover:bg-black/20 border-white/5 hover:border-white/10 opacity-80' 
                              : 'bg-black/20 hover:bg-black/40 border-white/5 hover:border-indigo-500/30'
                          }`}
                        >
                          <div className="space-y-1">
                            <h3 className="font-bold text-sm text-white flex items-center gap-2">
                              <span className="text-indigo-400">Ch.{chapter.order_number}</span>
                              <span>{chapter.title}</span>
                              {chapter.order_number === 1 && (
                                <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold">
                                  Free Trial
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {chapter.locked ? "Complete payment request verification to unlock" : "Available to read & exam"}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                            {chapter.locked ? (
                              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                                <Lock className="w-3.5 h-3.5" /> Locked
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
                                <Unlock className="w-3.5 h-3.5" /> Open Hub &rarr;
                              </div>
                            )}
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* 3. Lesson Viewer Screen */}
            {view === 'lesson' && selectedChapter && (
              <ChapterDetail 
                chapter={selectedChapter} 
                onBack={() => fetchSubjectDetails(selectedSubject.id)} 
                onStartQuiz={() => setView('quiz')} 
              />
            )}

            {/* 3.5 Quiz Screen */}
            {view === 'quiz' && selectedChapter && (
              <QuizView 
                chapter={selectedChapter}
                onClose={() => {
                  setView('lesson');
                  fetchSubjectDetails(selectedSubject.id);
                }}
                getAuthHeaders={getAuthHeaders}
                triggerToast={triggerToast}
                fetchUserProfile={fetchUserProfile}
              />
            )}
          </div>
        )}
      </main>

      {/* 4. Telegram Payment verification request overlay Modal */}
      <ReceiptUploadModal 
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSubmit={handlePaymentSubmit}
        loading={loading}
        paymentStatus={paymentStatus}
      />

      {/* 5. Chapter Hub Modal overlay */}
      <ChapterHubModal 
        isOpen={showChapterHub}
        onClose={() => {
          setShowChapterHub(false);
          if (selectedSubject) fetchSubjectDetails(selectedSubject.id);
        }}
        chapter={selectedChapter}
        getAuthHeaders={getAuthHeaders}
        triggerToast={triggerToast}
        fetchUserProfile={fetchUserProfile}
        onQuizPassSuccess={() => {
          if (selectedSubject) fetchSubjectDetails(selectedSubject.id);
        }}
      />

      {/* 6. Floating Telegram Support Button */}
      {token && user && (
        <a
          href="https://t.me/eduflow_pay_bot"
          target="_blank"
          rel="noopener noreferrer"
          title="Need help? Contact support on Telegram"
          className="fixed bottom-24 right-6 z-40 group"
        >
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center shadow-2xl shadow-sky-500/30 ring-2 ring-sky-400/20 hover:scale-110 transition-all duration-300 cursor-pointer">
            <Send className="w-6 h-6 text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <span className="absolute -top-10 right-0 bg-black/80 border border-white/10 text-[10px] text-gray-300 font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            💬 Telegram Support
          </span>
        </a>
      )}

      {/* 7. Floating AI Tutor Companion */}
      {token && user && (
        <FloatingAITutor 
          getAuthHeaders={getAuthHeaders}
          activeChapter={selectedChapter}
        />
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-white/5 py-6">
        <div className="max-w-7xl mx-auto px-6 text-center text-xs text-gray-500 flex flex-col md:flex-row justify-between items-center gap-4">
          <p>&copy; 2026 TutorCross EdTech Platform. All Rights Reserved.</p>
          <div className="flex items-center gap-4">
            <a
              href="https://t.me/eduflow_pay_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 transition-colors font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>@eduflow_pay_bot</span>
            </a>
            <span>&bull;</span>
            <span className="hover:text-gray-300 cursor-pointer">Terms of Service</span>
            <span>&bull;</span>
            <span className="hover:text-gray-300 cursor-pointer">Privacy Policy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
