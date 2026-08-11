import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, BrainCircuit, MessageSquare, Send, RefreshCw, AlertCircle, FileText, ChevronRight, User } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export default function StudyDashboard({ 
  getAuthHeaders, 
  triggerToast 
}) {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  
  // Socratic Chat states
  const [activeConcept, setActiveConcept] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [message, setMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Auto-scroll chat window
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatLoading]);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) {
      triggerToast("Please paste some study notes or exam sheet questions first.", "info");
      return;
    }

    setLoading(true);
    setReport(null);
    setActiveConcept(null);
    setChatHistory([]);

    try {
      const response = await fetch(`${API_BASE}/api/ai/diagnostic/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw_syllabus_text: inputText })
      });
      const data = await response.json();
      if (response.ok) {
        setReport(data);
        triggerToast("Diagnostic study report successfully parsed! 🧠", "success");
      } else {
        triggerToast(data.error || "Failed to analyze study text.", "error");
      }
    } catch (err) {
      triggerToast("Server connection error during diagnostic analysis.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConcept = (concept) => {
    setActiveConcept(concept);
    // Initialize chat history with an intro prompt from the AI
    setChatHistory([
      { 
        role: 'model', 
        content: `Hello! I noticed you are reviewing '${concept.concept}'. Rather than giving you direct code or answers, I'm here to help you work through it Socratically. What are your initial thoughts or questions on this topic?` 
      }
    ]);
  };

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || chatLoading) return;

    const userMsg = message.trim();
    setMessage('');
    
    // Optimistically update chat history
    const updatedHistory = [...chatHistory, { role: 'user', content: userMsg }];
    setChatHistory(updatedHistory);
    setChatLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/ai/socratic-chat/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          weak_concept: activeConcept.concept,
          chat_history: updatedHistory.slice(0, -1), // send past history
          new_user_message: userMsg
        })
      });
      const data = await response.json();
      if (response.ok) {
        setChatHistory(prev => [...prev, { role: 'model', content: data.response }]);
      } else {
        triggerToast("Failed to fetch tutor response.", "error");
      }
    } catch (err) {
      triggerToast("Network error in chat stream.", "error");
    } finally {
      setChatLoading(false);
    }
  };

  const getSeverityBadgeColor = (severity) => {
    switch (severity.toLowerCase()) {
      case 'high':
        return 'bg-red-500/10 border-red-500/30 text-red-400';
      case 'medium':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'low':
        return 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400';
      default:
        return 'bg-gray-500/10 border-gray-500/30 text-gray-400';
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-[#f3f4f6] animate-fade-in text-left">
      
      {/* Overview Intro Card */}
      <div className="bg-black/30 border border-white/5 rounded-3xl p-6 md:p-8 backdrop-blur-md space-y-3">
        <div className="flex items-center gap-2 text-indigo-400">
          <BrainCircuit className="w-6 h-6 animate-pulse" />
          <span className="text-xs uppercase font-extrabold tracking-wider">TutorCross AI Lab</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">AI Diagnostic Study Parser</h1>
        <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">
          Paste raw class notes, homework prompts, syllabus files, or past exam logs. Our Gemini parser will automatically index your topics, outline weaknesses, and launch a Socratic tutoring conversation.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Input Form & Reports */}
        <div className="lg:col-span-7 space-y-6">
          {/* Notes Input Panel */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Input Study Materials</span>
            </h2>
            
            <form onSubmit={handleGenerateReport} className="space-y-4">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                rows={8}
                required
                placeholder="Paste raw text here... e.g. 'I am struggling to understand Python decorators, local vs global variable scopes in functions, and how to query SQL tables using group by counts.'"
                className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-2xl px-4 py-3 text-xs text-white placeholder-gray-600 transition-all resize-none leading-relaxed"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-500/50 transition-all text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Concepts...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run AI Diagnostics</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Diagnostic Report Results Output */}
          {report && (
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-6 animate-fade-in">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">AI Remediation Roadmap</h3>
                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl text-xs text-gray-300 leading-relaxed">
                  {report.remediation_plan}
                </div>
              </div>

              {/* Weak spots list */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Identified Weak Spots</h3>
                <div className="space-y-3">
                  {report.weak_spots && report.weak_spots.length > 0 ? (
                    report.weak_spots.map((spot, idx) => (
                      <div 
                        key={idx} 
                        className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row justify-between gap-4 items-start md:items-center bg-black/40 ${
                          activeConcept?.concept === spot.concept 
                            ? 'border-indigo-500/50 shadow-md shadow-indigo-500/5' 
                            : 'border-white/5 hover:border-white/10'
                        }`}
                      >
                        <div className="space-y-1.5 text-left max-w-md">
                          <div className="flex items-center gap-2.5">
                            <span className="font-bold text-xs text-white">{spot.concept}</span>
                            <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${getSeverityBadgeColor(spot.severity)}`}>
                              {spot.severity} Priority
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 leading-relaxed">{spot.explanation}</p>
                        </div>

                        <button
                          onClick={() => handleSelectConcept(spot)}
                          className="w-full md:w-auto text-[11px] font-semibold bg-white/5 hover:bg-white/10 text-white px-4 py-2 border border-white/10 rounded-lg flex items-center justify-center gap-1 flex-shrink-0 transition-all"
                        >
                          <span>Tutoring Chat</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center p-6 text-gray-500 text-xs">
                      No weak concepts detected. Great job!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Socratic Chat widget */}
        <div className="lg:col-span-5">
          {activeConcept ? (
            <div className="bg-[#0f1016]/95 border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[520px] animate-fade-in">
              {/* Chat widget header */}
              <div className="p-4 bg-white/5 border-b border-white/5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
                  <MessageSquare className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-white truncate max-w-[200px]">Socratic AI Tutor</h3>
                  <p className="text-[10px] text-gray-500 truncate max-w-[200px]">Topic: {activeConcept.concept}</p>
                </div>
              </div>

              {/* Chat text message stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
                {chatHistory.map((msg, i) => (
                  <div 
                    key={i} 
                    className={`flex gap-3 max-w-[85%] ${
                      msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-white/10 text-indigo-400'
                    }`}>
                      {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : 'AI'}
                    </div>
                    
                    <div className={`p-3 rounded-2xl leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-indigo-500/20 border border-indigo-500/30 text-white rounded-tr-none' 
                        : 'bg-white/5 border border-white/5 text-gray-300 rounded-tl-none'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex gap-3 max-w-[85%] mr-auto items-center">
                    <div className="w-6 h-6 rounded-full bg-white/10 text-indigo-400 flex items-center justify-center text-[10px]">
                      AI
                    </div>
                    <div className="p-3 bg-white/5 border border-white/5 rounded-2xl rounded-tl-none text-gray-500 italic flex items-center gap-1.5">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Formulating Socratic question...</span>
                    </div>
                  </div>
                )}
                
                <div ref={chatEndRef} />
              </div>

              {/* Send message text box */}
              <form onSubmit={handleSendChatMessage} className="p-3 bg-black/40 border-t border-white/5 flex gap-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Respond to tutor's query..."
                  disabled={chatLoading}
                  className="flex-1 bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
                />
                <button
                  type="submit"
                  disabled={!message.trim() || chatLoading}
                  className="w-10 h-10 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 rounded-xl flex items-center justify-center flex-shrink-0 transition-all shadow-md shadow-indigo-500/10 text-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-black/10 border border-white/5 border-dashed rounded-3xl h-[520px] flex flex-col items-center justify-center p-6 text-center text-gray-500">
              <MessageSquare className="w-12 h-12 text-gray-600 mb-4 animate-pulse" />
              <h4 className="font-bold text-xs text-white">Tutoring Room Unoccupied</h4>
              <p className="text-[11px] text-gray-500 max-w-[220px] mx-auto mt-1">
                Run diagnostics and click "Tutoring Chat" on any weak concept spot to open the Socratic AI session.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
