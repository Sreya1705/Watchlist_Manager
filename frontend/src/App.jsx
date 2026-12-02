import { useEffect, useState } from 'react';

const API_URL = 'https://watchlist-manager-st6l.onrender.com';

const TYPE_BADGES = {
  Movie: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Show: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Anime: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

const STATUS_CONFIG = {
  Watched: {
    bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  'Planning to Watch': {
    bg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  Dropped: {
    bg: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    dot: 'bg-slate-400',
  },
};

const MOOD_PRESETS = [
  { label: '🍿 Popcorn Blockbuster', query: 'action-packed high octane blockbuster' },
  { label: '🧠 Mind Bender', query: 'deep psychological twisty sci-fi or mystery' },
  { label: '😂 Chill Laughs', query: 'lighthearted feel-good comfort comedy' },
  { label: '🌧️ Slow-Burn Drama', query: 'atmospheric character-driven intense drama' },
  { label: '⚡ Epic Anime', query: 'hype story with great battles or supernatural mystery' },
];

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('watchlist_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // App Data State
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Modals
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  // Form states
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Movie');
  const [genre, setGenre] = useState('Sci-Fi');
  const [status, setStatus] = useState('Planning to Watch');
  const [rating, setRating] = useState('');
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // AI Mood Picker
  const [mood, setMood] = useState('');
  const [aiPick, setAiPick] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const fetchWatchlist = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/watchlist`);
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setItems(data);
    } catch {
      setError('Backend service is waking up (~30s). Click retry shortly.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchWatchlist();
    }
  }, [currentUser]);

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');

    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Please fill in all required fields.');
      return;
    }

    if (authMode === 'signup' && !authName.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }

    const userData = {
      name: authMode === 'signup' ? authName.trim() : authEmail.split('@')[0],
      email: authEmail.trim(),
      avatar: (authMode === 'signup' ? authName.trim() : authEmail)[0].toUpperCase(),
    };

    localStorage.setItem('watchlist_user', JSON.stringify(userData));
    setCurrentUser(userData);
    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
  };

  const handleLogout = () => {
    localStorage.removeItem('watchlist_user');
    setCurrentUser(null);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`${API_URL}/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          type,
          genre,
          status,
          rating: rating ? Number(rating) : null,
          review,
        }),
      });
      setTitle('');
      setGenre('Sci-Fi');
      setStatus('Planning to Watch');
      setRating('');
      setReview('');
      setShowAdd(false);
      fetchWatchlist();
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    await fetch(`${API_URL}/watchlist/${editing.watchlist_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: editing.status,
        rating: editing.rating ? Number(editing.rating) : null,
        review: editing.review,
      }),
    });
    setEditing(null);
    fetchWatchlist();
  };

  const handleDelete = async (id) => {
    await fetch(`${API_URL}/watchlist/${id}`, { method: 'DELETE' });
    fetchWatchlist();
  };

  const triggerAi = async (moodQuery) => {
    const q = moodQuery || mood;
    if (!q.trim()) return;
    setAiLoading(true);
    setAiPick('');
    try {
      const res = await fetch(`${API_URL}/ai/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: q }),
      });
      const data = await res.json();
      setAiPick(data.recommendation);
    } catch {
      setAiPick('Recommendation engine is temporarily busy. Please retry.');
    } finally {
      setAiLoading(false);
    }
  };

  // Auth Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#060b18] via-[#040711] to-[#020307] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
        <div className="absolute -top-32 left-1/4 w-[500px] h-[350px] bg-blue-600/20 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-[500px] h-[350px] bg-cyan-500/15 rounded-full blur-[140px] pointer-events-none" />

        <div className="w-full max-w-md bg-gradient-to-b from-white/[0.08] to-white/[0.02] border border-blue-500/20 rounded-3xl p-8 backdrop-blur-2xl shadow-2xl relative z-10">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 via-sky-400 to-blue-500 p-[1px] mx-auto mb-4 shadow-xl shadow-blue-500/20">
              <div className="w-full h-full bg-[#060b18] rounded-[15px] flex items-center justify-center">
                <svg className="w-7 h-7 text-amber-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 6.75A2.75 2.75 0 016.75 4h10.5A2.75 2.75 0 0120 6.75v10.5A2.75 2.75 0 0117.25 20H6.75A2.75 2.75 0 014 17.25V6.75zM10.5 8.5v7l5.5-3.5-5.5-3.5z" />
                </svg>
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">Watchlist Studio</h1>
            <p className="text-xs text-slate-400 mt-2 font-medium">3-Tier Movie, Show & Anime Management Platform</p>
          </div>

          <div className="flex bg-[#03060f]/60 p-1 rounded-xl border border-white/[0.08] mb-6">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === 'login' ? 'bg-amber-400 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setAuthError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === 'signup' ? 'bg-amber-400 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Alex Johnson"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full bg-[#03060f]/80 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 transition"
                />
              </div>
            )}

            <div>
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full bg-[#03060f]/80 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 transition"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full bg-[#03060f]/80 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold py-3 rounded-xl text-sm shadow-lg shadow-amber-500/25 transition cursor-pointer mt-2"
            >
              {authMode === 'login' ? 'Sign In to Dashboard' : 'Register & Enter Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Dashboard calculations
  const filtered = items.filter((item) => {
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.genre.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'All' || item.type === filterType;
    const matchStatus = filterStatus === 'All' || item.status === filterStatus;
    return matchSearch && matchType && matchStatus;
  });

  const watchedCount = items.filter((i) => i.status === 'Watched').length;
  const planningCount = items.filter((i) => i.status === 'Planning to Watch').length;
  const droppedCount = items.filter((i) => i.status === 'Dropped').length;
  const ratedItems = items.filter((i) => i.rating);
  const avgRating = ratedItems.length
    ? (ratedItems.reduce((sum, i) => sum + i.rating, 0) / ratedItems.length).toFixed(1)
    : '—';
  const progressPercent = items.length ? Math.round((watchedCount / items.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#050914] via-[#03060f] to-[#010206] text-slate-100 selection:bg-amber-400 selection:text-slate-950 font-sans relative overflow-x-hidden">
      {/* Dual ambient lighting */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/4 w-[650px] h-[450px] bg-blue-600/15 rounded-full blur-[150px]" />
        <div className="absolute top-96 right-10 w-[550px] h-[400px] bg-indigo-700/15 rounded-full blur-[160px]" />
        <div className="absolute bottom-20 left-10 w-[550px] h-[350px] bg-sky-600/10 rounded-full blur-[160px]" />
      </div>

      {/* Header Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#050914]/85 border-b border-blue-500/15 shadow-lg shadow-black/20">
        <div className="max-w-6xl mx-auto px-5 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-sky-400 to-blue-500 p-[1px] shadow-lg shadow-blue-500/25">
              <div className="w-full h-full bg-[#050914] rounded-[15px] flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 6.75A2.75 2.75 0 016.75 4h10.5A2.75 2.75 0 0120 6.75v10.5A2.75 2.75 0 0117.25 20H6.75A2.75 2.75 0 014 17.25V6.75zM10.5 8.5v7l5.5-3.5-5.5-3.5z" />
                </svg>
              </div>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-xs">
                Watchlist Studio
              </h1>
              <p className="text-xs text-slate-400 font-medium">3-Tier Movie, Show & Anime Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-amber-500/25 transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Title
            </button>

            <div className="flex items-center gap-2 bg-white/[0.05] border border-blue-500/20 px-3 py-1.5 rounded-xl">
              <div className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center">
                {currentUser.avatar}
              </div>
              <span className="text-xs font-semibold text-slate-200 hidden sm:inline">
                {currentUser.name}
              </span>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="text-[11px] text-slate-400 hover:text-rose-400 transition ml-1 cursor-pointer font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-7 relative z-10">
        {/* Analytics Row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-b from-blue-950/30 to-black/40 border border-blue-500/20 p-4 rounded-2xl backdrop-blur-md shadow-lg shadow-black/20">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Collection</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-white tracking-tight">{items.length}</span>
              <span className="text-xs text-slate-400 font-medium">Titles</span>
            </div>
            <div className="mt-3 w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-amber-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${Math.min(items.length * 10, 100)}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-blue-950/30 to-black/40 border border-blue-500/20 p-4 rounded-2xl backdrop-blur-md shadow-lg shadow-black/20">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Completed</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-emerald-300 tracking-tight">{watchedCount}</span>
              <span className="text-xs text-slate-400 font-medium">{progressPercent}% rate</span>
            </div>
            <div className="mt-3 w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-emerald-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-blue-950/30 to-black/40 border border-blue-500/20 p-4 rounded-2xl backdrop-blur-md shadow-lg shadow-black/20">
            <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">Up Next</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-sky-300 tracking-tight">{planningCount}</span>
              <span className="text-xs text-slate-400 font-medium">{droppedCount} dropped</span>
            </div>
            <div className="mt-3 w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-sky-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${items.length ? (planningCount / items.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-blue-950/30 to-black/40 border border-blue-500/20 p-4 rounded-2xl backdrop-blur-md shadow-lg shadow-black/20">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Average Score</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-amber-300 tracking-tight">{avgRating}</span>
              <span className="text-xs text-slate-400 font-medium">out of 10</span>
            </div>
            <div className="mt-3 w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-amber-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${avgRating !== '—' ? (Number(avgRating) / 10) * 100 : 0}%` }}
              />
            </div>
          </div>
        </section>

        {/* CineAI Recommender */}
        <section className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-blue-950/60 via-[#071126] to-[#02050e] p-6 shadow-2xl shadow-blue-950/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
                ✨
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">CineAI Recommendation Engine</h2>
                <p className="text-xs text-slate-400 font-medium">Describe your mood, and AI will evaluate your queue to recommend the ideal match.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MOOD_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setMood(p.query);
                    triggerAi(p.query);
                  }}
                  className="text-[11px] font-semibold bg-white/[0.05] hover:bg-sky-500/20 border border-white/[0.08] hover:border-sky-400/40 text-slate-300 hover:text-white px-2.5 py-1 rounded-full transition cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              triggerAi();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="Type your vibe... (e.g., 'fast-paced mystery under 2 hours' or 'inspiring sci-fi')"
                className="w-full bg-[#02050e]/70 border border-blue-500/30 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400 transition"
              />
              {mood && (
                <button
                  type="button"
                  onClick={() => setMood('')}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={aiLoading}
              className="bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-sm px-6 py-3 rounded-xl shadow-lg shadow-sky-500/30 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  Analyzing Queue...
                </>
              ) : (
                'Find Match'
              )}
            </button>
          </form>

          {aiPick && (
            <div className="mt-4 p-4 rounded-xl bg-blue-900/30 border border-sky-400/30 backdrop-blur-md text-sm text-sky-100 flex items-start gap-3">
              <span className="text-xl">🎯</span>
              <div className="flex-1 leading-relaxed font-medium">{aiPick}</div>
            </div>
          )}
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-blue-950/20 border border-blue-500/20 p-3 rounded-2xl backdrop-blur-sm">
          <div className="flex flex-wrap gap-1 bg-[#02050e]/60 p-1 rounded-xl border border-white/[0.08]">
            {['All', 'Planning to Watch', 'Watched', 'Dropped'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterStatus === tab
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {tab}
                {tab === 'All'
                  ? ` (${items.length})`
                  : tab === 'Watched'
                  ? ` (${watchedCount})`
                  : tab === 'Planning to Watch'
                  ? ` (${planningCount})`
                  : ` (${droppedCount})`}
              </button>
            ))}
          </div>

          <div className="flex gap-2.5">
            <div className="relative flex-1 md:w-64">
              <input
                placeholder="Search title, genre..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#02050e]/60 border border-blue-500/25 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <svg className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 11 0 115 11a6 11 0 0112 0z" />
              </svg>
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-[#02050e]/60 border border-blue-500/25 text-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
            >
              <option value="All">All Formats</option>
              <option value="Movie">Movie</option>
              <option value="Show">Show</option>
              <option value="Anime">Anime</option>
            </select>
          </div>
        </section>

        {/* Content Cards */}
        {error && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
            <span className="text-sm text-amber-200 font-medium">{error}</span>
            <button onClick={fetchWatchlist} className="bg-amber-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
              Retry Connection
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-52 rounded-2xl bg-blue-950/20 border border-blue-500/10 animate-pulse p-5 space-y-4">
                <div className="h-4 bg-white/[0.08] rounded-md w-3/4" />
                <div className="h-3 bg-white/[0.05] rounded-md w-1/2" />
                <div className="h-16 bg-white/[0.03] rounded-md w-full" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-blue-500/20 rounded-3xl bg-blue-950/10">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-xl mb-3">
              🎬
            </div>
            <h3 className="text-base font-bold text-white">No titles in this view</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto font-medium">
              Start building your personal watchlist library by adding movies, shows, or animes.
            </p>
            <button
              onClick={() => setShowAdd(true)}
              className="mt-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
            >
              + Add Title Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const statusCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG['Planning to Watch'];
              const typeBadge = TYPE_BADGES[item.type] || TYPE_BADGES['Movie'];

              return (
                <article
                  key={item.watchlist_id}
                  className="group relative bg-gradient-to-b from-[#091226]/60 to-[#02050e]/80 hover:from-[#0d1a38]/80 hover:to-[#050b1a] border border-blue-500/20 hover:border-amber-400/50 rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10 backdrop-blur-md"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border uppercase tracking-wider ${typeBadge}`}>
                        {item.type}
                      </span>
                      {item.rating ? (
                        <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-lg text-amber-300 font-extrabold text-xs">
                          <span>★</span>
                          <span>{item.rating}/10</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium italic">Unrated</span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors leading-snug">
                      {item.title}
                    </h3>

                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-slate-300 bg-white/[0.05] border border-white/[0.08] px-2.5 py-0.5 rounded-md font-medium">
                        {item.genre}
                      </span>
                      <div className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${statusCfg.bg}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                        {item.status}
                      </div>
                    </div>

                    {item.review ? (
                      <p className="mt-3.5 text-xs text-slate-300 bg-[#02050e]/60 border border-blue-500/15 rounded-xl p-3 leading-relaxed italic line-clamp-3">
                        “{item.review}”
                      </p>
                    ) : (
                      <div className="h-4" />
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/[0.08] text-xs">
                    <span className="text-[10px] text-slate-500 font-mono">
                      #{item.watchlist_id}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setEditing(item)}
                        className="text-slate-400 hover:text-white font-medium transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.watchlist_id)}
                        className="text-slate-500 hover:text-rose-400 font-medium transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="bg-[#070e1f] border border-blue-500/30 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl relative"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">Add to Watchlist</h3>
                <p className="text-xs text-slate-400 font-medium">Save a new title to your collection.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full bg-white/[0.06] text-slate-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Title</label>
                <input
                  required
                  placeholder="e.g. Interstellar, Breaking Bad, Jujutsu Kaisen"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3 py-2 text-sm text-slate-200"
                  >
                    <option>Movie</option>
                    <option>Show</option>
                    <option>Anime</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Genre</label>
                  <input
                    placeholder="e.g. Sci-Fi, Thriller"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3 py-2 text-sm text-slate-200"
                  >
                    <option>Planning to Watch</option>
                    <option>Watched</option>
                    <option>Dropped</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Rating (1–10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    placeholder="Optional"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Personal Review / Notes</label>
                <textarea
                  rows="3"
                  placeholder="What makes this special or why do you want to watch it?"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-3 rounded-xl text-sm shadow-lg shadow-amber-400/20 transition cursor-pointer"
              >
                {submitting ? 'Saving to Supabase...' : 'Save Title'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-5 bg-white/[0.08] hover:bg-white/[0.12] text-slate-300 py-3 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdate}
            className="bg-[#070e1f] border border-blue-500/30 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-bold text-white">Update Entry</h3>
              <p className="text-xs text-amber-400 font-semibold mt-0.5">{editing.title}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Watch Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3.5 py-2.5 text-sm text-slate-200"
                >
                  <option>Planning to Watch</option>
                  <option>Watched</option>
                  <option>Dropped</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Rating (1–10)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="Rate 1 to 10"
                  value={editing.rating || ''}
                  onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
                  className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Review</label>
                <textarea
                  rows="3"
                  placeholder="Add your thoughts or review..."
                  value={editing.review || ''}
                  onChange={(e) => setEditing({ ...editing, review: e.target.value })}
                  className="w-full bg-[#02050e]/80 border border-blue-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                Update
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 bg-white/[0.08] hover:bg-white/[0.12] text-slate-300 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
