import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Send, RefreshCw, MessageSquare, Bot } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export default function FloatingAITutor({ 
  getAuthHeaders, 
  activeChapter 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { 
      sender: 'ai', 
      text: "Hello! I am your Socratic Study Companion. What code formula, database query, or logic concept are we exploring today? Remember, I won't just hand you the final code, but I will help you reason through the logic step-by-step!" 
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const chatBottomRef = useRef(null);

  // Auto scroll to chat bottom
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = inputText.trim();
    setInputText('');
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setLoading(true);

    // Determine target concept context
    const contextConcept = activeChapter ? activeChapter.title : 'General Tutoring';
    
    // Format history for backend socratic chat: [{"role": "user"|"model", "parts": ["..."]}]
    const chatHistory = messages.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [msg.text]
    }));

    try {
      const response = await fetch(`${API_BASE}/api/ai/socratic-chat/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          weak_concept: contextConcept,
          chat_history: chatHistory,
          new_user_message: userMsg
        })
      });
      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [...prev, { sender: 'ai', text: data.response }]);
      } else {
        setMessages(prev => [...prev, { sender: 'ai', text: "I experienced an issue communicating with the core engine. Could you restate that topic?" }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { sender: 'ai', text: "Connection error. Make sure our services are running." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 text-left">
      
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 bg-gradient-to-tr from-indigo-500 to-purple-500 hover:scale-105 active:scale-95 transition-all text-white rounded-full flex items-center justify-center shadow-xl shadow-indigo-500/20 relative group"
        >
          <Sparkles className="w-6 h-6 animate-pulse" />
          {/* Subtle notification badge */}
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border border-black rounded-full flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
          </span>
          {/* Tooltip */}
          <span className="absolute right-16 bg-[#0f1016]/95 border border-white/5 text-gray-300 font-semibold px-3 py-1.5 rounded-xl text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all shadow-xl">
            Ask Socratic AI Tutor
          </span>
        </button>
      )}

      {/* Expanded Chat Overlay */}
      {isOpen && (
        <div className="bg-[#0f1016]/95 border border-white/10 w-[360px] sm:w-[400px] h-[500px] rounded-3xl overflow-hidden shadow-2xl flex flex-col relative animate-fade-in text-[#f3f4f6]">
          
          {/* Header Panel */}
          <div className="p-4 border-b border-white/5 bg-black/20 flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Socratic AI Companion</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                </h4>
                <p className="text-[10px] text-gray-500">Connected to Gemini 2.5 Flash</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-all"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Messages Thread list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2.5 max-w-[85%] ${
                  msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                <div className={`w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center ${
                  msg.sender === 'user'
                    ? 'bg-purple-500/10 border border-purple-500/25 text-purple-400'
                    : 'bg-indigo-500/10 border border-indigo-500/25 text-indigo-400'
                }`}>
                  {msg.sender === 'user' ? <MessageSquare className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                <div className={`p-3 rounded-2xl leading-relaxed whitespace-pre-wrap border ${
                  msg.sender === 'user'
                    ? 'bg-purple-500/5 border-purple-500/10 text-white rounded-tr-none'
                    : 'bg-indigo-500/5 border-indigo-500/10 text-gray-200 rounded-tl-none'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5 max-w-[80%]">
                <div className="w-6 h-6 rounded-md bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 flex items-center justify-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl rounded-tl-none text-gray-500 italic">
                  Tutor is formulating guiding concepts...
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Input control box */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-white/5 bg-black/25 flex gap-2">
            <input
              type="text"
              required
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask for hints or explain code formulas..."
              className="flex-1 bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-all"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="w-10 h-10 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 transition-all text-white rounded-xl flex items-center justify-center flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
}
