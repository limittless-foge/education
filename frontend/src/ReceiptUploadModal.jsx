import React from 'react';
import { X, Lock, Upload, Send, RefreshCw, CheckCircle2, Sparkles } from 'lucide-react';

export default function ReceiptUploadModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  loading, 
  paymentStatus 
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm transition-all duration-300">
      <div className="bg-[#0f1016]/95 border border-white/10 max-w-lg w-full rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-[#f3f4f6]">
        
        {/* Close button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/5 border border-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Lock header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-red-500/10 border border-red-500/25 text-red-500 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-red-500/10">
            <Lock className="w-6 h-6 animate-pulse" />
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight">Syllabus Unit Locked</h3>
          <p className="text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
            Chapter 2 and beyond require verification. Send your VIP payment and submit the transaction receipt slip below to unlock.
          </p>
        </div>

        {/* Payment checklist */}
        <div className="bg-white/5 border border-white/5 rounded-2xl p-5 space-y-3.5 text-xs text-left">
          <h4 className="font-bold text-white border-b border-white/5 pb-2">Verification Checklist</h4>
          
          <div className="flex gap-3 items-start text-gray-400">
            <div className="w-5 h-5 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-[10px] mt-0.5">1</div>
            <div>
              Send VIP subscription payment via our official bot 
              <a href="https://t.me/eduflow_pay_bot" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#229ED9] hover:underline font-bold ml-1.5">
                @eduflow_pay_bot
              </a>.
            </div>
          </div>

          <div className="flex gap-3 items-start text-gray-400">
            <div className="w-5 h-5 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-[10px] mt-0.5">2</div>
            <div>Copy your Telegram username, reference ID or transaction code.</div>
          </div>

          <div className="flex gap-3 items-start text-gray-400">
            <div className="w-5 h-5 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-[10px] mt-0.5">3</div>
            <div>Submit the Telegram transaction code/receipt ID, payment amount, and upload the slip screenshot.</div>
          </div>
        </div>

        {/* Status / Submission form */}
        {paymentStatus.status === 'PENDING' ? (
          <div className="p-5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl text-xs space-y-2 text-left">
            <p className="font-bold flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" /> Verification Status: Pending
            </p>
            <p className="text-gray-400 leading-normal">
              Your request with transaction code <strong>{paymentStatus.details?.reference_number}</strong> is currently being reviewed by an admin. Verification may take up to 24 hours. Once approved, your platform access will unlock instantly.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 text-left">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Transaction Code / Receipt ID</label>
                <input 
                  name="reference_number"
                  type="text"
                  required
                  placeholder="e.g. TX-1002 or @username"
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Amount Paid ($)</label>
                <input 
                  name="amount"
                  type="text"
                  required
                  defaultValue="9.99"
                  className="w-full bg-white/5 border border-white/5 focus:border-indigo-500 outline-none rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Receipt Screenshot</label>
              <label htmlFor="screenshot-upload" className="flex items-center justify-center gap-2 p-3 bg-white/5 border border-dashed border-white/5 hover:border-indigo-500/50 hover:bg-white/10 rounded-xl cursor-pointer transition-all text-xs text-gray-400">
                <Upload className="w-4 h-4" />
                <span>Choose payment slip receipt screenshot</span>
              </label>
              <input 
                id="screenshot-upload"
                name="screenshot"
                type="file"
                accept="image/*,application/pdf"
                required
                className="hidden"
                onChange={(e) => {
                  const fileLabel = e.target.previousElementSibling.lastElementChild;
                  if (e.target.files[0]) {
                    fileLabel.textContent = e.target.files[0].name;
                    fileLabel.className = "text-indigo-400 font-semibold";
                  } else {
                    fileLabel.textContent = "Choose payment slip receipt screenshot";
                    fileLabel.className = "";
                  }
                }}
              />
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-500 hover:bg-indigo-600 transition-all text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting slips...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit for Verification</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
