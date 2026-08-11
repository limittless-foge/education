import React, { useState } from 'react';

export default function SignupView({ referredByCode, onRegisterSuccess, onSwitchToLogin }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gradeTier, setGradeTier] = useState('Grade 12 Prep');
  const [gender, setGender] = useState('Other');
  const [region, setRegion] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  
  // Multi-select discovery channels
  const [selectedChannels, setSelectedChannels] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Registration success state
  const [registeredUser, setRegisteredUser] = useState(null);
  const [copied, setCopied] = useState(false);

  const channelsList = [
    { id: 'YouTube', icon: '📺', label: 'YouTube' },
    { id: 'TikTok', icon: '📱', label: 'TikTok' },
    { id: 'Instagram', icon: '📸', label: 'Instagram' },
    { id: 'Telegram', icon: '✈️', label: 'Telegram' },
    { id: 'Friend', icon: '👥', label: 'Friend Referral' },
    { id: 'Facebook', icon: '🌐', label: 'Facebook' },
  ];

  const handleChannelToggle = (channelId) => {
    if (selectedChannels.includes(channelId)) {
      setSelectedChannels(selectedChannels.filter(c => c !== channelId));
    } else {
      setSelectedChannels([...selectedChannels, channelId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username || !password || !fullName || !age) {
      setError('Please fill in all required fields (Username, Password, Full Name, and Age).');
      return;
    }

    setLoading(true);
    setError('');

    const payload = {
      username,
      email,
      password,
      age: parseInt(age),
      first_name: fullName,
      grade_tier: gradeTier,
      gender,
      discovery_channels: selectedChannels,
      referred_by_code: referredByCode || '',
      telegram_handle: telegramHandle,
      role: 'student',
      region: gradeTier === 'Grade 12 Prep' || gradeTier === 'Prep 11' ? region : '',
      school_name: gradeTier === 'University' || gradeTier === 'Remedial' ? schoolName : ''
    };

    fetch('/api/auth/register/manual/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) {
          let errorMsg = 'Failed to register account.';
          if (typeof data === 'object') {
            errorMsg = Object.values(data).flat().join(' ');
          }
          throw new Error(errorMsg);
        }
        return data;
      })
      .then(data => {
        setLoading(false);
        setRegisteredUser(data.user);
        // Trigger success callback
        if (onRegisterSuccess) {
          onRegisterSuccess(data.token, data.user);
        }
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  };

  const copyReferralLink = () => {
    if (!registeredUser) return;
    const link = `${window.location.origin}/?ref=${registeredUser.referral_code}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (registeredUser) {
    return (
      <div className="text-center p-8 bg-black/40 border border-white/5 rounded-3xl backdrop-blur-xl max-w-lg w-full mx-auto shadow-2xl animate-fade-in">
        <div className="w-20 h-20 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-3xl font-extrabold text-white mb-2">Account Created!</h2>
        <p className="text-slate-400 text-sm mb-6">
          Welcome to TutorCross, <span className="text-violet-300 font-bold">{registeredUser.first_name}</span>. Your account is fully active!
        </p>

        {/* Share Referral Link Widget */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-left mb-8 shadow-inner">
          <span className="text-xs uppercase font-extrabold text-violet-400 tracking-wider block mb-2">
            Your Invitation Referral Code
          </span>
          <div className="text-2xl font-mono font-extrabold text-white mb-4 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 inline-block">
            {registeredUser.referral_code}
          </div>
          
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Share invitation link to unlock Chapters 2+
          </label>
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl p-2">
            <input 
              type="text" 
              readOnly 
              value={`${window.location.origin}/?ref=${registeredUser.referral_code}`}
              className="bg-transparent text-xs text-violet-300 font-mono outline-none flex-grow pl-2 overflow-x-auto" 
            />
            <button 
              onClick={copyReferralLink}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition duration-150 ${
                copied 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-violet-600 hover:bg-violet-500 text-white'
              }`}
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        <button 
          onClick={() => window.location.reload()}
          className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg transition duration-150"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl w-full mx-auto bg-black/40 border border-white/5 rounded-3xl p-8 backdrop-blur-xl shadow-2xl animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">Create Account</h2>
        <p className="text-slate-400 text-sm">Join the TutorCross learning portal to start master classes.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/25 text-red-400 rounded-2xl p-4 text-xs font-medium mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Username & Full Name Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Username *</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. janesmith"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Full Name *</label>
            <input 
              type="text" 
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="e.g. Jane Smith"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
        </div>

        {/* Password & Email Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Password *</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="e.g. jane@example.com"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
        </div>

        {/* Age, Gender & Grade Tier Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Age *</label>
            <input 
              type="number" 
              required
              min="1"
              value={age}
              onChange={e => setAge(e.target.value)}
              placeholder="18"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Gender</label>
            <select 
              value={gender}
              onChange={e => setGender(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-300"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Academic Tier</label>
            <select 
              value={gradeTier}
              onChange={e => setGradeTier(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-300"
            >
              <option value="Grade 12 Prep">Grade 12 Prep</option>
              <option value="Prep 11">Prep 11</option>
              <option value="University">Freshman / University</option>
              <option value="Remedial">Remedial Student</option>
            </select>
          </div>
        </div>

        {/* Dynamic Demographic Inputs (Region vs School Name) */}
        {(gradeTier === 'Grade 12 Prep' || gradeTier === 'Prep 11') ? (
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Geographic Region</label>
            <input 
              type="text" 
              value={region}
              onChange={e => setRegion(e.target.value)}
              placeholder="e.g. California, Mid-West, Western Cape"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
        ) : (
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">University / School Name</label>
            <input 
              type="text" 
              value={schoolName}
              onChange={e => setSchoolName(e.target.value)}
              placeholder="e.g. Stanford University, MIT"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
        )}

        {/* Telegram Handle & Referral Code Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Telegram Handle</label>
            <input 
              type="text" 
              value={telegramHandle}
              onChange={e => setTelegramHandle(e.target.value)}
              placeholder="@username"
              className="w-full bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-3 text-sm outline-none transition text-slate-100 placeholder-slate-600"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Referral Code (Optional)</label>
            <input 
              type="text" 
              disabled={!!referredByCode}
              value={referredByCode || ''}
              placeholder="e.g. PARTNERCODE"
              className="w-full bg-slate-950/50 border border-slate-850/50 rounded-xl px-4 py-3 text-sm outline-none text-slate-400 font-bold font-mono placeholder-slate-700 cursor-not-allowed"
            />
          </div>
        </div>

        {/* Multi-Select Discovery Grid */}
        <div>
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">How did you discover us?</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {channelsList.map(ch => {
              const isSelected = selectedChannels.includes(ch.id);
              return (
                <button
                  type="button"
                  key={ch.id}
                  onClick={() => handleChannelToggle(ch.id)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-sm font-medium transition duration-150 ${
                    isSelected 
                      ? 'bg-violet-600/25 border-violet-500 text-violet-200' 
                      : 'bg-slate-950 border-slate-850 hover:border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-base">{ch.icon}</span>
                  <span>{ch.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Action */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:opacity-95 transition-all text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2 mt-6"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
              <span>Create Account</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </>
          )}
        </button>
      </form>

      {/* Footer Switch */}
      <div className="text-center mt-6 text-sm text-slate-400 font-medium">
        Already have an account?{' '}
        <button 
          onClick={onSwitchToLogin}
          className="text-violet-400 hover:text-violet-300 font-bold outline-none"
        >
          Sign In
        </button>
      </div>
    </div>
  );
}
