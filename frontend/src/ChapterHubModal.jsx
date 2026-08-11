import React, { useState, useEffect, useRef } from 'react';
import { X, Video, FileText, BookOpen, GraduationCap, Timer, Award, CheckCircle2, XCircle, RefreshCw, AlertTriangle, ChevronRight } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export default function ChapterHubModal({
  isOpen,
  onClose,
  chapter,
  getAuthHeaders,
  triggerToast,
  fetchUserProfile,
  onQuizPassSuccess
}) {
  const [activeTab, setActiveTab] = useState('videos'); // 'videos', 'notes', 'lessons', 'exam'
  
  // Exam states
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [results, setResults] = useState(null);
  
  // 10 minutes (600 seconds) countdown timer
  const [timeLeft, setTimeLeft] = useState(600);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isOpen && activeTab === 'exam' && questions.length === 0) {
      fetchQuizQuestions();
    }
  }, [isOpen, activeTab]);

  // Handle timer start/stop depending on activeTab
  useEffect(() => {
    if (isOpen && activeTab === 'exam' && !results && questions.length > 0) {
      setTimeLeft(600);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            triggerToast("Time's up! Automatically submitting your exam answers.", "info");
            autoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, activeTab, questions, results]);

  if (!isOpen || !chapter) return null;

  const fetchQuizQuestions = async () => {
    setLoadingQuestions(true);
    try {
      const response = await fetch(`${API_BASE}/api/chapters/${chapter.id}/quiz/`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (response.ok) {
        setQuestions(data);
      } else {
        triggerToast(data.error || "Failed to load exam questions.", "error");
      }
    } catch (err) {
      triggerToast("Error connecting to server.", "error");
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleOptionSelect = (option) => {
    if (results) return;
    const questionId = questions[currentIdx].id;
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const submitQuiz = async (answersPayload = selectedAnswers) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmittingExam(true);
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
        fetchUserProfile(); // Refresh XP & streak stats
        if (data.passed) {
          triggerToast("Congratulations! You passed the exam and unlocked progression.", "success");
          if (onQuizPassSuccess) {
            onQuizPassSuccess();
          }
        } else {
          triggerToast("You did not score enough to pass. Try again!", "error");
        }
      } else {
        triggerToast(data.error || "Failed to submit exam.", "error");
      }
    } catch (err) {
      triggerToast("Error submitting exam.", "error");
    } finally {
      setSubmittingExam(false);
    }
  };

  const autoSubmit = () => {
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

  const handleRetry = () => {
    setResults(null);
    setSelectedAnswers({});
    setCurrentIdx(0);
    setTimeLeft(600);
    fetchQuizQuestions();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm text-left">
      <div className="bg-[#0f1016]/95 border border-white/10 max-w-4xl w-full rounded-3xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]">
        
        {/* Top Header Section */}
        <div className="border-b border-white/5 p-6 flex justify-between items-center bg-black/10">
          <div>
            <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold uppercase">
              Chapter {chapter.order_number} Hub
            </span>
            <h2 className="text-xl font-bold text-white mt-1">{chapter.title}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 border border-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex border-b border-white/5 bg-black/20 p-2 gap-2">
          {[
            { id: 'videos', name: 'Videos', icon: Video },
            { id: 'notes', name: 'Notes & Formulas', icon: FileText },
            { id: 'lessons', name: 'Lessons', icon: BookOpen },
            { id: 'exam', name: 'Chapter Exam', icon: GraduationCap },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          
          {/* VIDEOS TAB */}
          {activeTab === 'videos' && (
            <div className="space-y-6">
              <div className="aspect-video w-full rounded-2xl bg-black/50 border border-white/5 flex flex-col items-center justify-center relative overflow-hidden shadow-inner group cursor-pointer">
                {chapter.video_url ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 hover:bg-black/60 transition-all p-4">
                    <Video className="w-16 h-16 text-indigo-400 group-hover:scale-110 transition-all" />
                    <p className="text-sm font-bold text-white mt-4">Embedded Video Stream Available</p>
                    <a 
                      href={chapter.video_url} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-xs text-indigo-400 hover:underline mt-2 flex items-center gap-1"
                    >
                      <span>Open External Link</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="text-center space-y-2 p-6">
                    <Video className="w-12 h-12 text-gray-600 mx-auto" />
                    <p className="text-sm font-bold text-white">No Lecture Video Added</p>
                    <p className="text-xs text-gray-500">The instructor has not attached a video tutorial link to this unit.</p>
                  </div>
                )}
              </div>
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-white uppercase tracking-wider">Video Lecture Overview</h4>
                <p className="text-gray-400 leading-relaxed">
                  Review the code concepts, architectural details, and step-by-step implementations presented in this unit's recording.
                </p>
              </div>
            </div>
          )}

          {/* NOTES TAB */}
          {activeTab === 'notes' && (
            <div className="space-y-6">
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
                <h4 className="font-bold text-white flex items-center gap-2 border-b border-white/5 pb-2 text-sm">
                  <FileText className="w-4.5 h-4.5 text-indigo-400" />
                  <span>Lesson Formulas & Notes Reference</span>
                </h4>
                
                {chapter.notes_file ? (
                  <div className="flex items-center justify-between bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-4">
                    <div className="text-xs">
                      <p className="font-bold text-white">Download PDF Syllabus Notes</p>
                      <p className="text-gray-500 mt-0.5">Offline reference sheet</p>
                    </div>
                    <a
                      href={chapter.notes_file.startsWith('http') ? chapter.notes_file : `${API_BASE}${chapter.notes_file}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold rounded-lg text-xs"
                    >
                      Download PDF
                    </a>
                  </div>
                ) : null}

                <div className="text-xs text-gray-300 space-y-3 leading-relaxed">
                  <p className="font-bold text-white text-xs">Core Math / Tech Concept Formula:</p>
                  <pre className="bg-black/40 border border-white/5 rounded-xl p-4 font-mono text-indigo-300 overflow-x-auto text-[11px]">
{`# Socratic Formula Core Code Definition
# Django database querying standard structure:
result = CustomUser.objects.filter(is_vip=True).order_by('-date_joined')

# Quiz progression evaluation checklist:
passing_ratio = float(score_percentage) >= 60.0`}
                  </pre>
                  <p>
                    Review the syntax and conceptual models before initiating the evaluation exam. These formulas form the basis of the question generator algorithm.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* LESSONS TAB */}
          {activeTab === 'lessons' && (
            <div className="space-y-6">
              <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
                <h4 className="font-bold text-white flex items-center gap-2 border-b border-white/5 pb-2 text-sm">
                  <BookOpen className="w-4.5 h-4.5 text-indigo-400" />
                  <span>Practice Lesson Content</span>
                </h4>
                
                <div 
                  className="text-xs text-gray-300 leading-relaxed space-y-3 prose prose-invert"
                  dangerouslySetInnerHTML={{ __html: chapter.content || "<p class='text-gray-500 italic'>No lesson explanation text added yet.</p>" }}
                />
              </div>
            </div>
          )}

          {/* EXAM TAB */}
          {activeTab === 'exam' && (
            <div className="space-y-6">
              
              {loadingQuestions ? (
                <div className="flex flex-col items-center justify-center p-12 text-[#f3f4f6]">
                  <RefreshCw className="w-10 h-10 animate-spin text-indigo-400" />
                  <p className="mt-4 text-xs text-gray-400">Loading exam questions...</p>
                </div>
              ) : questions.length === 0 ? (
                <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-8 text-center text-xs space-y-3">
                  <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
                  <h4 className="font-bold text-white">No Questions Configured</h4>
                  <p className="text-gray-500 max-w-sm mx-auto">
                    The instructor has not added quiz questions to this unit yet.
                  </p>
                </div>
              ) : results ? (
                /* EXAM RESULTS */
                <div className="space-y-6 animate-fade-in text-xs">
                  <div className={`border rounded-2xl p-6 space-y-4 shadow-xl ${
                    results.passed ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${
                          results.passed 
                            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400' 
                            : 'bg-red-500/10 border-red-500/35 text-red-400'
                        }`}>
                          {results.passed ? "Passed (60% criterion)" : "Failed (Below 60%)"}
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1.5">Exam Percentage: {results.percentage}%</h3>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-black text-white">{results.score} / {results.total_questions}</p>
                        <p className="text-[10px] text-gray-500 font-bold uppercase">Correct</p>
                      </div>
                    </div>

                    <div className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                      <p className="font-bold text-indigo-400">+{results.xp_earned} XP Added</p>
                      {results.leveled_up && <span className="bg-indigo-500 text-white px-2 py-0.5 rounded font-bold text-[9px] animate-bounce">LEVEL UP! 🎉</span>}
                    </div>

                    <p className="text-gray-400 leading-relaxed">
                      {results.passed 
                        ? "Excellent job! You passed the chapter exam. Progression filters have been updated and you can proceed to the next unit." 
                        : "You did not achieve the required 60% passing criterion. Review the formulas and retry."
                      }
                    </p>

                    <div className="pt-2 flex gap-3">
                      {!results.passed && (
                        <button
                          onClick={handleRetry}
                          className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-white font-bold rounded-xl"
                        >
                          Retry Exam
                        </button>
                      )}
                      <button
                        onClick={onClose}
                        className="flex-1 bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2.5 rounded-xl text-center"
                      >
                        Close Chapter Hub
                      </button>
                    </div>
                  </div>

                  {/* Question Answers Review */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-white uppercase tracking-wider text-[10px]">Review Submissions</h4>
                    {results.results.map((item, idx) => (
                      <div key={item.question_id} className="bg-white/5 border border-white/5 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <p className="font-bold text-white">Q{idx + 1}. {item.question_text}</p>
                          {item.is_correct ? <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 flex-shrink-0" /> : <XCircle className="w-4.5 h-4.5 text-red-400 flex-shrink-0" />}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div className={`p-2 rounded border ${item.is_correct ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400' : 'bg-red-500/5 border-red-500/10 text-red-400'}`}>
                            <p className="text-gray-500">Your Choice:</p>
                            <p className="font-bold mt-0.5">{item.user_answer || "Unanswered"}</p>
                          </div>
                          {!item.is_correct && (
                            <div className="p-2 bg-emerald-500/5 border border-emerald-500/10 text-emerald-400 rounded">
                              <p className="text-gray-500">Correct Choice:</p>
                              <p className="font-bold mt-0.5">{item.correct_answer}</p>
                            </div>
                          )}
                        </div>

                        {item.explanation && (
                          <p className="text-gray-400 italic bg-black/20 p-2 rounded border border-white/5 text-[11px] leading-relaxed">
                            <strong>Explanation:</strong> {item.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* ACTIVE EXAM RUNNING */
                <div className="space-y-6 text-xs">
                  
                  {/* Timer & Progress Bar */}
                  <div className="flex justify-between items-center bg-black/30 border border-white/5 p-4 rounded-xl">
                    <span className="font-bold text-gray-400">
                      Question <span className="text-white font-extrabold">{currentIdx + 1}</span> of {questions.length}
                    </span>
                    <div className="flex items-center gap-1.5 font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                      <Timer className="w-3.5 h-3.5 text-amber-400" />
                      <span>{formatTime(timeLeft)}</span>
                    </div>
                  </div>

                  {/* Question Box */}
                  <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
                    <p className="text-sm font-bold text-white leading-relaxed">
                      {questions[currentIdx]?.text}
                    </p>

                    <div className="space-y-2">
                      {[
                        { key: 'A', text: questions[currentIdx]?.option_a },
                        { key: 'B', text: questions[currentIdx]?.option_b },
                        { key: 'C', text: questions[currentIdx]?.option_c },
                        { key: 'D', text: questions[currentIdx]?.option_d },
                      ].map(opt => (
                        <button
                          key={opt.key}
                          onClick={() => handleOptionSelect(opt.key)}
                          className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
                            (selectedAnswers[questions[currentIdx]?.id] || "") === opt.key
                              ? 'bg-indigo-500/10 border-indigo-500/50 text-white'
                              : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:border-white/10 hover:text-white'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            (selectedAnswers[questions[currentIdx]?.id] || "") === opt.key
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

                  {/* Navigation controls */}
                  <div className="flex justify-between items-center gap-3">
                    <button
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx(prev => prev - 1)}
                      className="px-4 py-2 bg-white/5 border border-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg font-bold"
                    >
                      Previous
                    </button>

                    {currentIdx === questions.length - 1 ? (
                      <button
                        onClick={() => submitQuiz()}
                        disabled={submittingExam}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 transition-all text-white font-bold py-2 rounded-lg text-center flex items-center justify-center gap-1.5"
                      >
                        {submittingExam ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Award className="w-4.5 h-4.5" />}
                        <span>Submit Exam Answers</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setCurrentIdx(prev => prev + 1)}
                        className="flex-1 bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-2 rounded-lg text-center"
                      >
                        Next Question
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
