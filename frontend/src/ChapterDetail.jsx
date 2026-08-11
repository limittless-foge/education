import React from 'react';
import { FileText, PlayCircle, GraduationCap, Award, ChevronLeft } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export default function ChapterDetail({ 
  chapter, 
  onBack, 
  onStartQuiz 
}) {
  if (!chapter) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-[#f3f4f6] animate-fade-in">
      {/* Back navigation button */}
      <button 
        onClick={onBack}
        className="text-xs text-gray-400 hover:text-white flex items-center gap-1.5 transition-all font-semibold"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Course Syllabus</span>
      </button>

      {/* Chapter overview header card */}
      <div className="bg-black/30 border border-white/5 rounded-3xl p-6 md:p-8 backdrop-blur-md space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-xs bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-bold px-3 py-1 rounded-full">
            Chapter {chapter.order_number}
          </span>
          {chapter.notes_file && (
            <span className="text-xs bg-purple-500/15 border border-purple-500/30 text-purple-400 font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <FileText className="w-3 h-3" /> Study Notes PDF
            </span>
          )}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{chapter.title}</h1>
      </div>

      {/* Main Grid containing reading and sidebar */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Left Side: Learning content */}
        <div className="md:col-span-2 space-y-6">
          {/* Simulated Video Player */}
          {chapter.video_url && (
            <div className="bg-black/40 border border-white/5 rounded-3xl overflow-hidden relative aspect-video flex flex-col items-center justify-center p-6 text-center group shadow-xl">
              <PlayCircle className="w-16 h-16 text-indigo-400 group-hover:scale-105 transition-all cursor-pointer drop-shadow-[0_0_15px_rgba(99,102,241,0.3)]" />
              <p className="mt-4 font-bold text-sm text-white">Video Lecture Stream Ready</p>
              <p className="text-xs text-gray-500">Click to watch video explanation from our top tutor</p>
            </div>
          )}

          {/* Text/HTML notes reader */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 md:p-8 text-sm text-gray-300 leading-relaxed space-y-4">
            <h2 className="text-white font-bold text-lg border-b border-white/5 pb-2 mb-4">Lesson Notes</h2>
            <div 
              className="prose prose-invert max-w-none space-y-4"
              dangerouslySetInnerHTML={{ __html: chapter.content }} 
            />
          </div>
        </div>

        {/* Right Side: Chapter Quiz and downloadable assets */}
        <div className="space-y-6">
          {/* Chapter Quiz entry card */}
          <div className="bg-black/40 border border-white/5 rounded-3xl p-6 space-y-4 text-center">
            <GraduationCap className="w-10 h-10 text-indigo-400 mx-auto" />
            <div className="space-y-1.5">
              <h3 className="font-bold text-white text-sm">Chapter Exam</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Complete a random set of multiple-choice questions. Score at least 60% to pass and unlock progression to subsequent chapters.
              </p>
            </div>
            <button 
              onClick={onStartQuiz}
              className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10"
            >
              <Award className="w-4 h-4" /> Start Chapter Quiz
            </button>
          </div>

          {/* Resources card */}
          {chapter.notes_file && (
            <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
              <h3 className="font-bold text-xs text-white uppercase tracking-wider">Resources</h3>
              <a 
                href={chapter.notes_file.startsWith('http') ? chapter.notes_file : `${API_BASE}${chapter.notes_file}`} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-xs font-semibold text-gray-300 hover:text-white"
              >
                <FileText className="w-5 h-5 text-purple-400" />
                <div className="text-left">
                  <p className="truncate font-semibold text-white">Download PDF Guide</p>
                  <p className="text-[10px] text-gray-500">Comprehensive study manual</p>
                </div>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
