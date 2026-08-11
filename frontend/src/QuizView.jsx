import React, { useState, useEffect, useRef } from 'react';
import { Award, RefreshCw, ChevronRight, CheckCircle, XCircle, AlertTriangle, Timer, LogOut } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export default function QuizView({ 
  chapter, 
  onClose, 
  getAuthHeaders, 
  triggerToast,
  fetchUserProfile
}) {
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  
  // 5 minutes (300 seconds) countdown timer
  const [timeLeft, setTimeLeft] = useState(300);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchQuizQuestions();
    
    // Start timer
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          triggerToast("Time's up! Submitting your answers automatically.", "info");
          autoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const fetchQuizQuestions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/chapters/${chapter.id}/quiz/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setQuestions(data);
      } else {
        triggerToast(data.error || "Failed to load quiz questions.", "error");
        onClose();
      }
    } catch (err) {
      triggerToast("Error connecting to server.", "error");
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (option) => {
    if (results) return; // quiz already finished
    const questionId = questions[currentIdx].id;
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const submitQuiz = async (answersPayload = selectedAnswers) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/api/chapters/${chapter.id}/quiz/`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ answers: answersPayload })
      });
      const data = await response.json();
      if (response.ok) {
        setResults(data);
        fetchUserProfile(); // update streak / XP
      } else {
        triggerToast(data.error || "Failed to submit quiz.", "error");
      }
    } catch (err) {
      triggerToast("Error submitting quiz details.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const autoSubmit = () => {
    // If timer expires, build payload and submit
    const finalPayload = {};
    questions.forEach(q => {
      finalPayload[q.id] = selectedAnswers[q.id] || "";
    });
    submitQuiz(finalPayload);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-[#f3f4f6]">
        <RefreshCw className="w-10 h-10 animate-spin text-indigo-400" />
        <p className="mt-4 text-xs text-gray-400">Assembling random chapter quiz...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="bg-black/30 border border-white/5 rounded-3xl p-8 text-center text-[#f3f4f6] space-y-4 max-w-md mx-auto">
        <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
        <h3 className="font-bold text-white">No Questions Available</h3>
        <p className="text-xs text-gray-400">There are no questions configured for this chapter yet. Check back later!</p>
        <button onClick={onClose} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-xs font-semibold">
          Back to Chapter
        </button>
      </div>
    );
  }

  // Quiz Results Interface
  if (results) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto text-[#f3f4f6] animate-fade-in text-left">
        {/* Results summary card */}
        <div className={`border rounded-3xl p-6 md:p-8 space-y-6 backdrop-blur-md shadow-2xl ${
          results.passed 
            ? 'bg-emerald-500/5 border-emerald-500/20' 
            : 'bg-red-500/5 border-red-500/20'
        }`}>
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${
                results.passed 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}>
                {results.passed ? "Passed Exam" : "Failed Exam"}
              </span>
              <h2 className="text-2xl font-bold text-white mt-2">Your Exam Score: {results.percentage}%</h2>
            </div>
            <div className="text-right">
              <p className="text-3xl font-extrabold text-white">{results.score}/{results.total_questions}</p>
              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Correct Answers</p>
            </div>
          </div>

          <div className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between text-xs">
            <div className="space-y-0.5">
              <p className="font-bold text-white">+{results.xp_earned} XP Gained</p>
              <p className="text-[10px] text-gray-400">Total chapter progress updated</p>
            </div>
            {results.leveled_up && (
              <span className="text-[10px] bg-indigo-500 text-white font-extrabold px-3 py-1 rounded-full animate-bounce">
                LEVELED UP! 🎉
              </span>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs text-gray-300">
              {results.passed 
                ? "Excellent job! You met the 60% progression criteria. The next chapter has been successfully unlocked." 
                : "You did not achieve the required 60% score. We recommend re-reading the chapter notes and trying the exam again."
              }
            </p>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={onClose}
              className="flex-1 bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-3.5 rounded-xl text-xs text-center"
            >
              Continue to Syllabus
            </button>
            {!results.passed && (
              <button 
                onClick={() => {
                  setResults(null);
                  setSelectedAnswers({});
                  setCurrentIdx(0);
                  setTimeLeft(300);
                  fetchQuizQuestions();
                }}
                className="px-5 py-3.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-xs font-semibold text-white transition-all"
              >
                Retry Quiz
              </button>
            )}
          </div>
        </div>

        {/* Detailed Question Review List */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wider uppercase">Question Review</h3>
          {results.results.map((item, idx) => (
            <div key={item.question_id} className="bg-black/20 border border-white/5 rounded-2xl p-5 space-y-3.5 text-xs">
              <div className="flex justify-between items-start gap-3">
                <p className="font-bold text-white leading-normal">
                  <span className="text-indigo-400 font-extrabold mr-1">Q{idx + 1}.</span> {item.question_text}
                </p>
                {item.is_correct ? (
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className={`p-2.5 rounded-xl border ${
                  item.is_correct 
                    ? 'bg-emerald-500/5 border-emerald-500/15 text-emerald-400' 
                    : 'bg-red-500/5 border-red-500/15 text-red-400'
                }`}>
                  <p className="text-[10px] text-gray-500 font-semibold uppercase">Your Answer</p>
                  <p className="font-bold mt-0.5">{item.user_answer || "Unanswered"}</p>
                </div>
                
                {!item.is_correct && (
                  <div className="p-2.5 bg-emerald-500/5 border border-emerald-500/15 text-emerald-400 rounded-xl">
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">Correct Answer</p>
                    <p className="font-bold mt-0.5">{item.correct_answer}</p>
                  </div>
                )}
              </div>

              {item.explanation && (
                <div className="p-3 bg-white/5 border border-white/5 rounded-xl text-gray-400 leading-relaxed">
                  <span className="font-bold text-white">Explanation: </span> {item.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Active Quiz Playing Interface
  const currentQuestion = questions[currentIdx];
  const isLastQuestion = currentIdx === questions.length - 1;
  const currentSelection = selectedAnswers[currentQuestion.id] || "";

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-[#f3f4f6] animate-fade-in text-left">
      
      {/* Top quiz state bar */}
      <div className="flex items-center justify-between bg-black/30 border border-white/5 rounded-2xl px-5 py-3.5 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-gray-400">
            Question <strong className="text-white">{currentIdx + 1}</strong> of {questions.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
          <Timer className="w-3.5 h-3.5" />
          <span>{formatTime(timeLeft)}</span>
        </div>
        <button 
          onClick={onClose}
          className="text-gray-400 hover:text-white flex items-center gap-1 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Quit</span>
        </button>
      </div>

      {/* Main Active Question Card */}
      <div className="bg-black/20 border border-white/5 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl">
        <h2 className="text-lg font-bold text-white leading-normal">
          {currentQuestion.text}
        </h2>

        {/* Options list */}
        <div className="space-y-3">
          {[
            { key: 'A', text: currentQuestion.option_a },
            { key: 'B', text: currentQuestion.option_b },
            { key: 'C', text: currentQuestion.option_c },
            { key: 'D', text: currentQuestion.option_d },
          ].map((opt) => (
            <button
              key={opt.key}
              onClick={() => handleOptionSelect(opt.key)}
              className={`w-full text-left p-4 rounded-2xl border text-xs flex items-center gap-4 transition-all ${
                currentSelection === opt.key 
                  ? 'bg-indigo-500/10 border-indigo-500/60 text-white shadow-md shadow-indigo-500/5' 
                  : 'bg-white/5 border-white/5 text-gray-300 hover:bg-white/10 hover:border-white/10'
              }`}
            >
              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 transition-all ${
                currentSelection === opt.key 
                  ? 'bg-indigo-500 text-white' 
                  : 'bg-white/10 text-gray-400'
              }`}>
                {opt.key}
              </span>
              <span className="leading-relaxed">{opt.text}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Navigation buttons */}
      <div className="flex gap-4">
        <button
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx(prev => prev - 1)}
          className="px-5 py-3.5 bg-white/5 border border-white/5 rounded-xl text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-all"
        >
          Previous
        </button>
        
        {isLastQuestion ? (
          <button
            onClick={() => submitQuiz()}
            disabled={submitting}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 transition-all text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Evaluating quiz...</span>
              </>
            ) : (
              <>
                <Award className="w-4 h-4" />
                <span>Submit Exam Answers</span>
              </>
            )}
          </button>
        ) : (
          <button
            onClick={() => setCurrentIdx(prev => prev + 1)}
            className="flex-1 bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10"
          >
            <span>Next Question</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
