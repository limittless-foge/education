import React, { useState, useEffect } from 'react';

export default function ProductionDashboard({ token, onLogout }) {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('All');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = () => {
    setLoading(true);
    fetch('/api/production/metrics/', {
      headers: {
        'Authorization': `Token ${token}`,
        'Content-Type': 'application/json'
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load metrics. Make sure you are logged in as a production partner.');
        return res.json();
      })
      .then(data => {
        setMetrics(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  };

  const copyReferralLink = () => {
    if (!metrics) return;
    const link = `${window.location.origin}/?ref=${metrics.referral_code}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-violet-400 font-medium">Fetching production metrics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-red-950/30 border border-red-500/20 rounded-2xl p-6 text-center shadow-xl backdrop-blur-md">
          <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-red-200 mb-2">Access Denied</h2>
          <p className="text-red-400/80 mb-6">{error}</p>
          <button 
            onClick={onLogout}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-medium rounded-xl transition duration-150 shadow-lg shadow-red-900/30"
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  // Filter students
  const filteredStudents = metrics?.students.filter(s => {
    const matchesSearch = 
      s.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.region.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.school_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTier = tierFilter === 'All' || s.grade_tier === tierFilter;
    return matchesSearch && matchesTier;
  }) || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-violet-500/30">
      {/* Top Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-violet-900/30">
              TC
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
                TutorCross
              </span>
              <span className="text-[10px] uppercase font-bold text-violet-400 block tracking-widest leading-none">
                Production Partner
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={fetchMetrics}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors"
              title="Refresh Data"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3 3 3m-3-3v12" />
              </svg>
            </button>
            <button 
              onClick={onLogout}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-slate-700 rounded-xl text-sm font-medium transition duration-150"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Banner Card & Copy Link Widget */}
        <div className="relative overflow-hidden bg-slate-900/30 border border-slate-800/80 rounded-3xl p-8 mb-8 shadow-xl backdrop-blur-md">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-violet-600/10 to-indigo-600/10 rounded-full blur-3xl -z-10"></div>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold text-white mb-2">Welcome Back, Production Partner!</h1>
              <p className="text-slate-400">
                Track your real-time channel conversions, view referral analytics, and monitor how your audience signs up to TutorCross.
              </p>
            </div>
            <div className="w-full lg:max-w-md bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-inner">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Your Custom Referral Link
              </label>
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-850 rounded-xl p-2.5">
                <input 
                  type="text" 
                  readOnly 
                  value={`${window.location.origin}/?ref=${metrics?.referral_code}`}
                  className="bg-transparent text-sm text-violet-300 font-mono outline-none flex-grow pl-1 overflow-x-auto" 
                />
                <button 
                  onClick={copyReferralLink}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap ${
                    copied 
                      ? 'bg-emerald-600 text-white' 
                      : 'bg-violet-600 hover:bg-violet-500 text-white shadow-md shadow-violet-900/20'
                  }`}
                >
                  {copied ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics KPI Dashboard Deck */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Clicks summary */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-violet-400">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
              </svg>
            </div>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Total Clicks</span>
            <div className="text-4xl font-extrabold text-white mt-2 font-mono">
              {metrics?.clicks || 0}
            </div>
            <p className="text-xs text-slate-400/80 mt-2">Unique views generated via link</p>
          </div>

          {/* Registrations summary */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-emerald-400">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Successful Sign-ups</span>
            <div className="text-4xl font-extrabold text-white mt-2 font-mono">
              {metrics?.total_signups || 0}
            </div>
            <p className="text-xs text-slate-400/80 mt-2">Registered student accounts</p>
          </div>

          {/* Conversion rate summary */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-amber-400">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
              </svg>
            </div>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Conversion Ratio</span>
            <div className="text-4xl font-extrabold text-white mt-2 font-mono">
              {metrics?.conversion_rate || 0}%
            </div>
            <p className="text-xs text-slate-400/80 mt-2">Clicks converted to active sign-ups</p>
          </div>
        </div>

        {/* Demographic breakdowns & lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          
          {/* Institutional Breakdown */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              Sign-ups by Academic Institution
            </h3>
            <div className="flex-grow overflow-y-auto max-h-64 pr-1">
              {metrics?.institutions && metrics.institutions.length > 0 ? (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800/50">
                      <th className="pb-3 font-semibold">School Name</th>
                      <th className="pb-3 text-right font-semibold">Sign-ups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30">
                    {metrics.institutions.map((inst, index) => (
                      <tr key={index} className="hover:bg-slate-800/20">
                        <td className="py-3 font-medium text-slate-200">{inst.name}</td>
                        <td className="py-3 text-right text-slate-300 font-mono font-bold">{inst.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center text-slate-500 py-12">
                  No institutional conversion data logged yet.
                </div>
              )}
            </div>
          </div>

          {/* Regional Distribution */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              Sign-ups by Geographic Region
            </h3>
            <div className="flex-grow overflow-y-auto max-h-64 pr-1">
              {metrics?.regions && metrics.regions.length > 0 ? (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800/50">
                      <th className="pb-3 font-semibold">Region</th>
                      <th className="pb-3 text-right font-semibold">Sign-ups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30">
                    {metrics.regions.map((reg, index) => (
                      <tr key={index} className="hover:bg-slate-800/20">
                        <td className="py-3 font-medium text-slate-200">{reg.name}</td>
                        <td className="py-3 text-right text-slate-300 font-mono font-bold">{reg.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center text-slate-500 py-12">
                  No regional conversion data logged yet.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Detailed Referred Student Directory */}
        <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 shadow-lg backdrop-blur-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-xl font-bold text-white">Referred Student Directory</h3>
              <p className="text-slate-400 text-sm">Verify and inspect every single student conversion.</p>
            </div>
            
            {/* Filters Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <input 
                type="text" 
                placeholder="Search name, school, region..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-950 border border-slate-850 hover:border-slate-800 focus:border-violet-500 rounded-xl px-4 py-2 text-sm outline-none transition duration-150 text-slate-100 placeholder-slate-500 w-64"
              />
              <select 
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-xl px-4 py-2 text-sm outline-none transition duration-150 text-slate-300"
              >
                <option value="All">All Tiers</option>
                <option value="Grade 12 Prep">Grade 12 Prep</option>
                <option value="University">Freshman / University</option>
                <option value="Prep 11">Prep 11</option>
                <option value="Remedial">Remedial</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredStudents.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800/80">
                    <th className="pb-3 font-semibold">Name</th>
                    <th className="pb-3 font-semibold">Academic Tier</th>
                    <th className="pb-3 font-semibold text-center">Age</th>
                    <th className="pb-3 font-semibold">Geographic Region</th>
                    <th className="pb-3 font-semibold">Institution</th>
                    <th className="pb-3 font-semibold">Registration Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-800/10">
                      <td className="py-3.5 font-bold text-slate-200">{student.first_name}</td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-block border ${
                          student.grade_tier === 'Grade 12 Prep' 
                            ? 'bg-violet-500/10 text-violet-400 border-violet-500/20'
                            : student.grade_tier === 'University'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : student.grade_tier === 'Prep 11'
                            ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}>
                          {student.grade_tier}
                        </span>
                      </td>
                      <td className="py-3.5 text-center text-slate-300 font-mono font-medium">{student.age || '—'}</td>
                      <td className="py-3.5 text-slate-300 font-medium">{student.region}</td>
                      <td className="py-3.5 text-slate-300 font-medium">{student.school_name}</td>
                      <td className="py-3.5 text-slate-400 font-mono text-xs">
                        {new Date(student.date_joined).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center text-slate-500 py-16">
                <svg className="w-12 h-12 text-slate-600 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <p className="font-semibold mb-1 text-slate-400">No conversions match your filters</p>
                <p className="text-xs text-slate-500">Try adjusting your search criteria or filter options above.</p>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
