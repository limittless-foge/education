import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Check, X, BookOpen, PlusCircle, RefreshCw, FileText, 
  ExternalLink, HelpCircle, Sparkles, TrendingUp, Users, Award, 
  Send, BarChart3, PieChart, Layers, Trash2, Copy, CheckSquare, Search, GraduationCap
} from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

// SVG Donut Chart component for Grade Tier and Gender breakdowns
function SVGDonutChart({ data, title }) {
  let accumulatedPercent = 0;
  const total = data.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="flex flex-col items-center justify-center bg-black/30 border border-white/5 rounded-3xl p-6 relative overflow-hidden backdrop-blur-md">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
        <PieChart className="w-3.5 h-3.5 text-indigo-400" />
        <span>{title}</span>
      </h4>
      {total === 0 ? (
        <div className="h-40 flex items-center justify-center text-xs text-gray-500">No data available</div>
      ) : (
        <>
          <div className="relative w-40 h-40">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="12" />
              {data.map((item, idx) => {
                const r = 40;
                const circumference = 2 * Math.PI * r;
                const strokeDasharray = circumference;
                const strokeDashoffset = circumference - (item.percentage / 100) * circumference;
                const rotation = (accumulatedPercent / 100) * 360;
                accumulatedPercent += item.percentage;
                return (
                  <circle
                    key={idx}
                    cx="50"
                    cy="50"
                    r={r}
                    fill="transparent"
                    stroke={item.color}
                    strokeWidth="12"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    transform={`rotate(${rotation} 50 50)`}
                    className="transition-all duration-700 ease-out hover:stroke-[14px] cursor-pointer"
                    title={`${item.name}: ${item.count} (${item.percentage}%)`}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[9px] text-gray-500 font-extrabold uppercase tracking-widest">Total</span>
              <span className="text-2xl font-black text-white">{total}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-5 w-full text-[10px] text-gray-400 font-bold uppercase">
            {data.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5 justify-start">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                <span className="truncate">{item.name}: {item.count} ({item.percentage}%)</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// CSS Bar Chart component for Discovery Channel and Age distribution
function CSSBarChart({ data, title, isAge = false }) {
  const maxVal = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="flex flex-col bg-black/30 border border-white/5 rounded-3xl p-6 relative overflow-hidden backdrop-blur-md w-full">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
        <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
        <span>{title}</span>
      </h4>
      {data.length === 0 ? (
        <div className="h-40 flex items-center justify-center text-xs text-gray-500">No data available</div>
      ) : (
        <div className="flex items-end justify-between h-40 gap-3 border-b border-white/5 pb-2">
          {data.map((item, idx) => {
            const heightPct = (item.count / maxVal) * 100;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                <div className="absolute -top-10 scale-0 group-hover:scale-100 transition-all duration-200 bg-indigo-600 text-white text-[9px] font-bold py-1 px-2 rounded shadow-xl pointer-events-none z-10 whitespace-nowrap">
                  {item.name || item.age}: {item.count} signups
                </div>
                <div 
                  className="w-full rounded-t-lg transition-all duration-700 ease-out cursor-pointer hover:brightness-110"
                  style={{ 
                    height: `${heightPct}%`, 
                    backgroundColor: item.color || '#6366f1',
                    boxShadow: `0 0 15px ${(item.color || '#6366f1')}20` 
                  }}
                />
                <span className="text-[9px] text-gray-500 font-extrabold uppercase mt-2 truncate w-full text-center">
                  {isAge ? item.age : item.name}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard({ getAuthHeaders, triggerToast }) {
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline', 'referrals', 'demographics', 'publishing'
  const [receipts, setReceipts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [loadingReceipts, setLoadingReceipts] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  
  // Pipeline Filters
  const [pipelineFilter, setPipelineFilter] = useState('ALL'); // 'ALL', 'WEB', 'TELEGRAM'

  // Telegram Simulator State
  const [simUsername, setSimUsername] = useState('');
  const [simTgHandle, setSimTgHandle] = useState('');
  const [simAmount, setSimAmount] = useState('29.99');
  const [simRef, setSimRef] = useState('');
  const [simulating, setSimulating] = useState(false);

  // Referral State
  const [partners, setPartners] = useState([]);
  const [students, setStudents] = useState([]);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerCode, setPartnerCode] = useState('');

  // Demographics State
  const [demographics, setDemographics] = useState(null);
  const [loadingDemographics, setLoadingDemographics] = useState(false);

  // Publishing State
  const [subjectTitle, setSubjectTitle] = useState('');
  const [subjectDesc, setSubjectDesc] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterOrder, setChapterOrder] = useState('2');
  const [chapterVideo, setChapterVideo] = useState('');
  const [chapterContent, setChapterContent] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctAns, setCorrectAns] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [generatingExplanation, setGeneratingExplanation] = useState(false);

  // Fetch receipts and curriculum
  const [dashboardData, setDashboardData] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Fetch receipts and curriculum
  useEffect(() => {
    fetchDashboardData();
    fetchSubjectsAndChapters();
  }, []);

  // Sync data whenever switching tabs
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab !== 'publishing') {
      fetchDashboardData();
    } else {
      fetchSubjectsAndChapters();
    }
  };

  const fetchDashboardData = async () => {
    setLoadingDashboard(true);
    try {
      const response = await fetch(`${API_BASE}/api/admin/dashboard/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setDashboardData(data);
        setReceipts(data.receipts || []);
        setPartners(data.referral_partners || []);
        setStudents(data.student_referrals || []);
        setDemographics(data.demographics || null);
      } else {
        triggerToast("Failed to fetch admin dashboard metrics.", "error");
      }
    } catch (err) {
      console.error("Dashboard fetch error", err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  const fetchSubjectsAndChapters = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/subjects/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setSubjects(data);
        const allChaps = [];
        data.forEach(sub => {
          if (sub.chapters) {
            sub.chapters.forEach(chap => {
              allChaps.push({ ...chap, subjectTitle: sub.title });
            });
          }
        });
        setChapters(allChaps);
      }
    } catch (err) {
      console.error("Error loading curriculum maps", err);
    }
  };

  const handleApproveReceipt = async (id) => {
    setActionLoadingId(id);
    try {
      const response = await fetch(`${API_BASE}/api/admin/receipts/${id}/approve/`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (response.ok) {
        triggerToast("Receipt approved! VIP status unlocked for user.", "success");
        fetchDashboardData();
      } else {
        triggerToast("Failed to approve transaction.", "error");
      }
    } catch (err) {
      triggerToast("Network error during approval.", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectReceipt = async (id) => {
    setActionLoadingId(id);
    try {
      const response = await fetch(`${API_BASE}/api/admin/receipts/${id}/reject/`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (response.ok) {
        triggerToast("Receipt rejected successfully.", "info");
        fetchDashboardData();
      } else {
        triggerToast("Failed to reject transaction.", "error");
      }
    } catch (err) {
      triggerToast("Network error during rejection.", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreatePartner = async (e) => {
    e.preventDefault();
    if (!partnerName.trim()) {
      triggerToast("Partner name is required.", "info");
      return;
    }
    try {
      const response = await fetch(`${API_BASE}/api/admin/referral-analytics/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: partnerName,
          referral_code: partnerCode
        })
      });
      const data = await response.json();
      if (response.ok) {
        triggerToast("Referral partner generated successfully!", "success");
        setPartnerName('');
        setPartnerCode('');
        fetchDashboardData();
      } else {
        triggerToast(data.error || "Failed to create partner.", "error");
      }
    } catch (err) {
      triggerToast("Server connection error.", "error");
    }
  };

  const handleSimulateTelegram = async (e) => {
    e.preventDefault();
    if (!simUsername.trim()) {
      triggerToast("Please input the student username to simulate.", "info");
      return;
    }
    setSimulating(true);
    try {
      const response = await fetch(`${API_BASE}/api/admin/simulate-telegram-payment/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: simUsername,
          telegram_handle: simTgHandle,
          amount: simAmount,
          reference_number: simRef
        })
      });
      const data = await response.json();
      if (response.ok) {
        triggerToast("Telegram receipt simulated and queued successfully!", "success");
        setSimUsername('');
        setSimTgHandle('');
        setSimRef('');
        setPipelineFilter('TELEGRAM'); // Switch to see simulated receipt
        fetchDashboardData();
      } else {
        triggerToast(data.error || "Simulation failed.", "error");
      }
    } catch (err) {
      triggerToast("Network error executing simulation.", "error");
    } finally {
      setSimulating(false);
    }
  };

  // Curriculum publishing forms submit
  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/api/admin/subjects/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ title: subjectTitle, description: subjectDesc })
      });
      if (response.ok) {
        triggerToast("Subject created successfully!", "success");
        setSubjectTitle('');
        setSubjectDesc('');
        fetchSubjectsAndChapters();
      } else {
        triggerToast("Failed to create subject.", "error");
      }
    } catch (err) {
      triggerToast("Server connection failed.", "error");
    }
  };

  const handleCreateChapter = async (e) => {
    e.preventDefault();
    if (!selectedSubjectId) {
      triggerToast("Please select a subject.", "info");
      return;
    }
    try {
      const response = await fetch(`${API_BASE}/api/admin/chapters/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject: selectedSubjectId,
          title: chapterTitle,
          order_number: parseInt(chapterOrder),
          video_url: chapterVideo || null,
          content: chapterContent
        })
      });
      if (response.ok) {
        triggerToast("Chapter created successfully!", "success");
        setChapterTitle('');
        setChapterOrder('2');
        setChapterVideo('');
        setChapterContent('');
        fetchSubjectsAndChapters();
      } else {
        triggerToast("Failed to create chapter.", "error");
      }
    } catch (err) {
      triggerToast("Server connection failed.", "error");
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!selectedChapterId) {
      triggerToast("Please select a chapter.", "info");
      return;
    }
    try {
      const response = await fetch(`${API_BASE}/api/admin/questions/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          chapter: selectedChapterId,
          text: questionText,
          option_a: optA,
          option_b: optB,
          option_c: optC,
          option_d: optD,
          correct_answer: correctAns,
          explanation: explanation
        })
      });
      if (response.ok) {
        triggerToast("Question added successfully!", "success");
        setQuestionText('');
        setOptA('');
        setOptB('');
        setOptC('');
        setOptD('');
        setCorrectAns('A');
        setExplanation('');
      } else {
        triggerToast("Failed to add question.", "error");
      }
    } catch (err) {
      triggerToast("Server connection failed.", "error");
    }
  };

  const handleGenerateExplanation = async () => {
    if (!questionText.trim()) {
      triggerToast("Please input the Question Text first.", "info");
      return;
    }
    setGeneratingExplanation(true);
    try {
      const response = await fetch(`${API_BASE}/api/admin/generate-explanation/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: questionText,
          option_a: optA,
          option_b: optB,
          option_c: optC,
          option_d: optD,
          correct_answer: correctAns
        })
      });
      const data = await response.json();
      if (response.ok) {
        setExplanation(data.explanation);
        triggerToast("AI explanation generated successfully!", "success");
      } else {
        triggerToast(data.error || "Failed to generate explanation.", "error");
      }
    } catch (err) {
      triggerToast("Error communicating with AI endpoint.", "error");
    } finally {
      setGeneratingExplanation(false);
    }
  };

  // Filter receipt list
  const filteredReceipts = receipts.filter(r => {
    if (pipelineFilter === 'ALL') return true;
    if (pipelineFilter === 'TELEGRAM') return r.is_telegram;
    if (pipelineFilter === 'WEB') return !r.is_telegram;
    return true;
  });

  // Prepare chart colors
  const chartColors = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

  return (
    <div className="space-y-8 max-w-7xl mx-auto text-[#f3f4f6] animate-fade-in text-left">
      
      {/* Header Panel */}
      <div className="bg-gradient-to-br from-black/40 to-indigo-950/20 border border-white/5 rounded-3xl p-6 md:p-8 backdrop-blur-md flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-2xl relative overflow-hidden">
        <div className="space-y-3 z-10">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldAlert className="w-5 h-5" />
            <span className="text-xs uppercase font-extrabold tracking-wider">TutorCross Platform Core</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Master Admin Workspace</h1>
          <p className="text-xs text-gray-400 max-w-xl">
            Control center to approve payments, inspect referral channel acquisitions, analyze student demographic parameters, and publish curriculum details.
          </p>
        </div>
        <div className="flex bg-white/5 border border-white/5 p-1 rounded-2xl z-10 w-full md:w-auto scrollbar-none overflow-x-auto">
          {[
            { id: 'pipeline', label: 'Approval Pipeline', icon: CheckSquare },
            { id: 'referrals', label: 'Referral Analytics', icon: Award },
            { id: 'demographics', label: 'Demographics & Data', icon: TrendingUp },
            { id: 'publishing', label: 'Curriculum Editor', icon: BookOpen },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active 
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================== */}
      {/* TAB 1: VERIFICATION PIPELINE & TELEGRAM QUEUE */}
      {/* ========================================== */}
      {activeTab === 'pipeline' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Main approvals */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-6 shadow-xl">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-400" />
                    <span>Payment Verification Requests</span>
                  </h2>
                  <p className="text-[11px] text-gray-500">Review student receipts. Approving unlocks Chapter 2+ and grants VIP status.</p>
                </div>
                
                <div className="flex items-center gap-2.5 self-end sm:self-auto">
                  <div className="flex bg-white/5 border border-white/5 p-0.5 rounded-xl text-[10px] font-bold">
                    {['ALL', 'WEB', 'TELEGRAM'].map(filterOpt => (
                      <button
                        key={filterOpt}
                        onClick={() => setPipelineFilter(filterOpt)}
                        className={`py-1.5 px-3 rounded-lg uppercase tracking-wider transition-all ${
                          pipelineFilter === filterOpt 
                            ? 'bg-indigo-500 text-white shadow-sm' 
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {filterOpt}
                      </button>
                    ))}
                  </div>
                  <button 
                    onClick={fetchReceipts}
                    className="p-2 hover:bg-white/5 border border-white/5 rounded-xl text-gray-400 hover:text-white transition-all flex items-center gap-1.5"
                    title="Refresh Data"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingReceipts ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {loadingReceipts ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <RefreshCw className="w-10 h-10 animate-spin text-indigo-500" />
                  <span className="text-xs text-gray-500">Loading transactional pipeline...</span>
                </div>
              ) : filteredReceipts.length === 0 ? (
                <div className="text-center py-16 text-xs text-gray-500 italic bg-white/[0.01] rounded-2xl border border-dashed border-white/5">
                  No payment verification requests match your filter.
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredReceipts.map((receipt) => (
                    <div 
                      key={receipt.id}
                      className="bg-white/5 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                    >
                      <div className="flex items-start gap-4">
                        {receipt.is_telegram ? (
                          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 flex-shrink-0 shadow-lg shadow-sky-500/5">
                            <span className="font-extrabold text-[10px] uppercase">TG</span>
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 flex-shrink-0 shadow-lg shadow-indigo-500/5">
                            <span className="font-extrabold text-[10px] uppercase">WEB</span>
                          </div>
                        )}
                        <div className="space-y-1.5 text-left">
                          <div className="flex items-center gap-2.5">
                            <span className="font-bold text-white text-sm">{receipt.username}</span>
                            {receipt.is_telegram ? (
                              <span className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[9px] font-extrabold uppercase flex items-center gap-1">
                                Telegram: {receipt.telegram_handle || 'Unknown'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] font-extrabold uppercase">
                                Web Portal
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-gray-400">
                            <div>Amount: <strong className="text-indigo-400 font-bold">${receipt.amount}</strong></div>
                            <div>Ref: <code className="font-mono text-gray-300">{receipt.reference_number}</code></div>
                            <div className="col-span-2 text-gray-500">Date: {new Date(receipt.created_at).toLocaleString()}</div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-white/5 pt-3.5 md:pt-0">
                        <div className="text-left md:text-right">
                          <span className="text-[10px] text-gray-500 uppercase font-extrabold block mb-1">Receipt Screenshot</span>
                          {receipt.screenshot ? (
                            <a 
                              href={receipt.screenshot.startsWith('http') ? receipt.screenshot : `${API_BASE}${receipt.screenshot}`}
                              target="_blank" 
                              rel="noreferrer"
                              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
                            >
                              <span>Inspect Slip</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-gray-600 font-bold italic">No Attachment</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {receipt.approval_status === 'PENDING' ? (
                            <>
                              <button
                                onClick={() => handleApproveReceipt(receipt.id)}
                                disabled={actionLoadingId !== null}
                                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-lg shadow-emerald-500/10"
                              >
                                <Check className="w-4.5 h-4.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => handleRejectReceipt(receipt.id)}
                                disabled={actionLoadingId !== null}
                                className="px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                              >
                                <X className="w-4.5 h-4.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : (
                            <span className={`text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-xl border ${
                              receipt.approval_status === 'APPROVED' 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                                : 'bg-red-500/10 border-red-500/20 text-red-400'
                            }`}>
                              {receipt.approval_status}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>

          {/* Right sidebar webhook simulator */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-gradient-to-b from-sky-950/20 to-black/20 border border-sky-500/20 rounded-3xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 text-sky-400">
                <Send className="w-5 h-5" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Telegram Webhook Simulator</h3>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                EdTech platforms integrate with Telegram bots to upload transaction receipt slips. Simulate a webhook callback payload hitting the server instantly.
              </p>
              
              <form onSubmit={handleSimulateTelegram} className="space-y-3 pt-2 text-left">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Student Username *</label>
                  <input
                    type="text"
                    required
                    value={simUsername}
                    onChange={(e) => setSimUsername(e.target.value)}
                    placeholder="e.g. admin"
                    className="w-full bg-white/5 border border-white/5 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-700 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Telegram Handle</label>
                  <input
                    type="text"
                    value={simTgHandle}
                    onChange={(e) => setSimTgHandle(e.target.value)}
                    placeholder="e.g. @admin_tg"
                    className="w-full bg-white/5 border border-white/5 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-700 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Amount ($)</label>
                    <input
                      type="text"
                      required
                      value={simAmount}
                      onChange={(e) => setSimAmount(e.target.value)}
                      placeholder="29.99"
                      className="w-full bg-white/5 border border-white/5 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-700 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Ref Hash Code</label>
                    <input
                      type="text"
                      value={simRef}
                      onChange={(e) => setSimRef(e.target.value)}
                      placeholder="Auto-Generated"
                      className="w-full bg-white/5 border border-white/5 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-700 transition-all"
                    />
                  </div>
                </div>
                
                <button
                  type="submit"
                  disabled={simulating}
                  className="w-full bg-sky-500 hover:bg-sky-600 disabled:opacity-50 transition-all text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/10 mt-3"
                >
                  {simulating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Dispatch Telegram Payload</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* TAB 2: PRODUCTION & REFERRAL PERFORMANCE  */}
      {/* ========================================== */}
      {activeTab === 'referrals' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Referral Partner Table */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-6 shadow-xl">
              
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-400" />
                    <span>Production Channel Acquisitions</span>
                  </h2>
                  <p className="text-[11px] text-gray-500">View exact counts of registered students using custom production links or student invite codes.</p>
                </div>
                <button 
                  onClick={fetchReferralAnalytics}
                  className="p-2 hover:bg-white/5 border border-white/5 rounded-xl text-gray-400 hover:text-white transition-all"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingReferrals ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loadingReferrals ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <RefreshCw className="w-10 h-10 animate-spin text-indigo-500" />
                </div>
              ) : partners.length === 0 && students.length === 0 ? (
                <div className="text-center py-16 text-xs text-gray-500 italic">No referral channels exist in the database.</div>
              ) : (
                <div className="space-y-8">
                  {/* Production Partners Section */}
                  {partners.length > 0 && (
                    <div className="space-y-4">
                      <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block">Influencers & YouTubers Channels</span>
                      <div className="grid gap-4">
                        {partners.map(partner => (
                          <div key={partner.id} className="bg-white/5 border border-white/5 hover:border-white/10 transition-all rounded-2xl p-5 space-y-4 text-left">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div>
                                <h3 className="font-bold text-white text-sm">{partner.name}</h3>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                                  <span>Partner Code: <strong>{partner.referral_code}</strong></span>
                                  <span>•</span>
                                  <span>Added {new Date(partner.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 text-xs font-black py-1.5 px-3 rounded-lg">
                                  {partner.total_signups} Sign-ups
                                </span>
                                <button
                                  onClick={() => {
                                    const link = `${window.location.origin}/?ref=${partner.referral_code}`;
                                    navigator.clipboard.writeText(link);
                                    triggerToast("Partner referral link copied!", "success");
                                  }}
                                  className="p-2 hover:bg-white/5 border border-white/5 rounded-lg text-gray-400 hover:text-white transition-all"
                                  title="Copy Referral Link"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Category Breakdowns */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/5 pt-4">
                              {Object.entries(partner.categories).map(([category, count]) => {
                                const percentage = partner.total_signups > 0 ? Math.round((count / partner.total_signups) * 100) : 0;
                                return (
                                  <div key={category} className="space-y-1.5">
                                    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400">
                                      <span className="truncate">{category}</span>
                                      <span>{count}</span>
                                    </div>
                                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-indigo-500 rounded-full transition-all duration-700" 
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Student Invite codes */}
                  {students.length > 0 && (
                    <div className="space-y-4">
                      <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block">Student Invite Codes (Viral Loop)</span>
                      <div className="grid gap-4">
                        {students.map(student => (
                          <div key={student.id} className="bg-white/5 border border-white/5 hover:border-white/10 transition-all rounded-2xl p-5 space-y-4 text-left">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div>
                                <h3 className="font-bold text-white text-sm">{student.name}</h3>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                                  <span>Referral Code: <strong>{student.referral_code}</strong></span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="bg-purple-500/15 border border-purple-500/20 text-purple-400 text-xs font-black py-1.5 px-3 rounded-lg">
                                  {student.total_signups} Invites
                                </span>
                                <button
                                  onClick={() => {
                                    const link = `${window.location.origin}/?ref=${student.referral_code}`;
                                    navigator.clipboard.writeText(link);
                                    triggerToast("Invite link copied!", "success");
                                  }}
                                  className="p-2 hover:bg-white/5 border border-white/5 rounded-lg text-gray-400 hover:text-white transition-all"
                                  title="Copy Invite Link"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/5 pt-4">
                              {Object.entries(student.categories).map(([category, count]) => {
                                const percentage = student.total_signups > 0 ? Math.round((count / student.total_signups) * 100) : 0;
                                return (
                                  <div key={category} className="space-y-1.5">
                                    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400">
                                      <span className="truncate">{category}</span>
                                      <span>{count}</span>
                                    </div>
                                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-purple-500 rounded-full transition-all duration-700" 
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* Right Create custom Referral Code Form */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-black/20 border border-white/5 rounded-3xl p-5 space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <PlusCircle className="w-4.5 h-4.5 text-indigo-400" />
                <span>Create Production Link</span>
              </h3>
              
              <form onSubmit={handleCreatePartner} className="space-y-3 pt-2 text-left">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Partner Name *</label>
                  <input
                    type="text"
                    required
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="e.g. YouTube Channel Alpha"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Custom Code (optional)</label>
                  <input
                    type="text"
                    value={partnerCode}
                    onChange={(e) => setPartnerCode(e.target.value)}
                    placeholder="e.g. YOUTUBEMASTER"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all font-mono"
                  />
                  <p className="text-[9px] text-gray-500">Defaults to auto-generated code if blank.</p>
                </div>
                
                <button
                  type="submit"
                  className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2.5 rounded-xl text-xs mt-3 shadow-lg shadow-indigo-500/10"
                >
                  Generate Referral Link
                </button>
              </form>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* TAB 3: STUDENT DEMOGRAPHICS & ANALYTICS  */}
      {/* ========================================== */}
      {activeTab === 'demographics' && (
        <div className="space-y-8">
          
          {loadingDemographics ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <RefreshCw className="w-10 h-10 animate-spin text-indigo-500" />
              <span className="text-xs text-gray-500">Aggregating signup metrics...</span>
            </div>
          ) : !demographics ? (
            <div className="text-center py-16 text-xs text-gray-500 italic">Analytics report failed to generate.</div>
          ) : (
            <>
              {/* Stats highlights row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-black/30 border border-white/5 rounded-3xl p-6 backdrop-blur-md flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Total Enrolled Students</span>
                    <h3 className="text-3xl font-black text-white">{demographics.total_users}</h3>
                  </div>
                  <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>
                <div className="bg-black/30 border border-white/5 rounded-3xl p-6 backdrop-blur-md flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">VIP Subscribers</span>
                    <h3 className="text-3xl font-black text-white">{demographics.vip_users}</h3>
                  </div>
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                </div>
                <div className="bg-black/30 border border-white/5 rounded-3xl p-6 backdrop-blur-md flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Free Trial Accounts</span>
                    <h3 className="text-3xl font-black text-white">{demographics.free_users}</h3>
                  </div>
                  <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 text-pink-400 rounded-2xl flex items-center justify-center">
                    <Layers className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Demographics distributions charts */}
              <div className="grid md:grid-cols-2 gap-8">
                {/* 1. Grade Tier distribution */}
                <SVGDonutChart 
                  title="Academics / Grade Distribution" 
                  data={demographics.grade_distribution.map((item, idx) => ({ ...item, color: chartColors[idx % chartColors.length] }))} 
                />

                {/* 2. Gender distribution */}
                <SVGDonutChart 
                  title="Gender Breakdown" 
                  data={demographics.gender_distribution.map((item, idx) => ({ ...item, color: chartColors[(idx + 2) % chartColors.length] }))} 
                />

                {/* 3. Discovery channel distribution */}
                <CSSBarChart 
                  title="Acquisition Discovery Channels" 
                  data={demographics.discovery_distribution.map((item, idx) => ({ ...item, color: chartColors[(idx + 3) % chartColors.length] }))} 
                />

                {/* 4. Age distribution */}
                <CSSBarChart 
                  title="Sign-ups by Student Age" 
                  isAge={true}
                  data={demographics.age_distribution.map((item, idx) => ({ ...item, color: '#a855f7' }))} 
                />
              </div>

              {/* Region and school listings */}
              <div className="grid md:grid-cols-2 gap-8 text-xs text-left">
                {/* Region Distribution */}
                <div className="bg-black/30 border border-white/5 rounded-3xl p-6 backdrop-blur-md space-y-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Search className="w-4 h-4 text-indigo-400" />
                    <span>Top Regions & Preparation hubs</span>
                  </h4>
                  <div className="divide-y divide-white/5">
                    {demographics.region_distribution.length === 0 ? (
                      <div className="py-4 text-center text-gray-500 italic">No region data saved yet.</div>
                    ) : (
                      demographics.region_distribution.map((reg, idx) => (
                        <div key={idx} className="py-3 flex justify-between items-center">
                          <span className="font-semibold text-white">{idx+1}. {reg.name}</span>
                          <span className="bg-white/5 border border-white/5 px-2 py-0.5 rounded text-gray-400 font-bold">
                            {reg.count} ({reg.percentage}%)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Institution (school_name) Distribution */}
                <div className="bg-black/30 border border-white/5 rounded-3xl p-6 backdrop-blur-md space-y-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-400" />
                    <span>Top Enrolled Universities & Schools</span>
                  </h4>
                  <div className="divide-y divide-white/5">
                    {demographics.institution_distribution.length === 0 ? (
                      <div className="py-4 text-center text-gray-500 italic">No school/university data saved yet.</div>
                    ) : (
                      demographics.institution_distribution.map((sch, idx) => (
                        <div key={idx} className="py-3 flex justify-between items-center">
                          <span className="font-semibold text-white truncate max-w-[200px]">{idx+1}. {sch.name}</span>
                          <span className="bg-white/5 border border-white/5 px-2 py-0.5 rounded text-gray-400 font-bold">
                            {sch.count} ({sch.percentage}%)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

        </div>
      )}

      {/* ========================================== */}
      {/* TAB 4: CURRICULUM EDITOR & PUBLISHING  */}
      {/* ========================================== */}
      {activeTab === 'publishing' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column forms */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Form 1: Add Subject */}
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-3">
                <PlusCircle className="w-4.5 h-4.5 text-indigo-400" />
                <span>Create Subject</span>
              </h3>
              
              <form onSubmit={handleCreateSubject} className="space-y-3 pt-2 text-left">
                <input
                  type="text"
                  required
                  value={subjectTitle}
                  onChange={(e) => setSubjectTitle(e.target.value)}
                  placeholder="Subject Title (e.g. Python Fundamentals)"
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                />
                <textarea
                  required
                  value={subjectDesc}
                  onChange={(e) => setSubjectDesc(e.target.value)}
                  placeholder="Description details..."
                  rows={2}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all resize-none"
                />
                <button
                  type="submit"
                  className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2 rounded-xl text-xs"
                >
                  Publish Subject
                </button>
              </form>
            </div>

            {/* Form 2: Add Chapter */}
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-3">
                <PlusCircle className="w-4.5 h-4.5 text-indigo-400" />
                <span>Create Chapter</span>
              </h3>
              
              <form onSubmit={handleCreateChapter} className="space-y-3 pt-2 text-left">
                <select
                  required
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full bg-black/60 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-gray-300 transition-all"
                >
                  <option value="">Select Target Subject...</option>
                  {subjects.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.title}</option>
                  ))}
                </select>
                
                <input
                  type="text"
                  required
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder="Chapter Title"
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    value={chapterOrder}
                    onChange={(e) => setChapterOrder(e.target.value)}
                    placeholder="Order No."
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                  />
                  <input
                    type="text"
                    value={chapterVideo}
                    onChange={(e) => setChapterVideo(e.target.value)}
                    placeholder="Video URL (optional)"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                  />
                </div>

                <textarea
                  required
                  value={chapterContent}
                  onChange={(e) => setChapterContent(e.target.value)}
                  placeholder="Chapter Lesson Content (HTML format accepted)..."
                  rows={3}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all resize-none"
                />

                <button
                  type="submit"
                  className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2 rounded-xl text-xs"
                >
                  Publish Chapter
                </button>
              </form>
            </div>

          </div>

          {/* Right Column form */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Form 3: Add Question */}
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-white/5 pb-3">
                <HelpCircle className="w-4.5 h-4.5 text-indigo-400" />
                <span>Create Quiz Question</span>
              </h3>
              
              <form onSubmit={handleCreateQuestion} className="space-y-3 pt-2 text-left">
                <select
                  required
                  value={selectedChapterId}
                  onChange={(e) => setSelectedChapterId(e.target.value)}
                  className="w-full bg-black/60 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-gray-300 transition-all"
                >
                  <option value="">Select Target Chapter...</option>
                  {chapters.map(chap => (
                    <option key={chap.id} value={chap.id}>
                      {chap.subjectTitle} - Ch.{chap.order_number} ({chap.title})
                    </option>
                  ))}
                </select>

                <textarea
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Question query text..."
                  rows={2}
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all resize-none"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={optA}
                    onChange={(e) => setOptA(e.target.value)}
                    placeholder="Option A"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 transition-all"
                  />
                  <input
                    type="text"
                    required
                    value={optB}
                    onChange={(e) => setOptB(e.target.value)}
                    placeholder="Option B"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 transition-all"
                  />
                  <input
                    type="text"
                    required
                    value={optC}
                    onChange={(e) => setOptC(e.target.value)}
                    placeholder="Option C"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 transition-all"
                  />
                  <input
                    type="text"
                    required
                    value={optD}
                    onChange={(e) => setOptD(e.target.value)}
                    placeholder="Option D"
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 transition-all"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 items-center">
                  <label className="text-[10px] text-gray-500 font-bold uppercase text-right">Correct Ans:</label>
                  <select
                    required
                    value={correctAns}
                    onChange={(e) => setCorrectAns(e.target.value)}
                    className="col-span-2 bg-black/60 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2 text-xs text-gray-300 transition-all"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Answer Explanation</label>
                    <button
                      type="button"
                      disabled={generatingExplanation}
                      onClick={handleGenerateExplanation}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold transition-all flex items-center gap-1"
                    >
                      {generatingExplanation ? (
                        <>
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Auto-Generate with AI</span>
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    required
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Detailed answer explanation..."
                    rows={2}
                    className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2 rounded-xl text-xs"
                >
                  Publish Question
                </button>
              </form>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
