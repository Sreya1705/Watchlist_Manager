import { useEffect, useState } from 'react';

const API_URL = 'https://watchlist-manager-st6l.onrender.com';

const TYPE_BADGES = {
  Movie: 'bg-[#faebee] text-[#541628] border-[#e4b5bf]',
  Show: 'bg-[#f3edf9] text-[#4d2269] border-[#d6c4e8]',
  Anime: 'bg-[#fdeff3] text-[#701a35] border-[#f2c1cf]',
};

const STATUS_CONFIG = {
  Watched: {
    bg: 'bg-[#edf6ee] text-[#1b4d24] border-[#c0e3c5]',
    dot: 'bg-[#2e7d32]',
  },
  'Planning to Watch': {
    bg: 'bg-[#faebef] text-[#5c152a] border-[#e8bcc7]',
    dot: 'bg-[#7a1b37]',
  },
  Dropped: {
    bg: 'bg-[#fcf0f2] text-[#731f2d] border-[#f0c2ca]',
    dot: 'bg-[#a32236]',
  },
};

const MOOD_PRESETS = [
  '🍿 Action Popcorn',
  '🧠 Mind Bender Thriller',
  '😂 Comfort Comedy',
  '🌧️ Slow-Burn Drama',
  '⚡ Supernatural Anime',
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

  // Page Navigation: 'library' | 'add' | 'dropped' | 'ai'
  const [activePage, setActivePage] = useState('library');

  // App Data
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Library Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Add Form State
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Movie');
  const [genre, setGenre] = useState('Sci-Fi');
  const [status, setStatus] = useState('Planning to Watch');
  const [rating, setRating] = useState('');
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);

  // Edit Modal
  const [editing, setEditing] = useState(null);

  // AI Suite State
  const [aiTool, setAiTool] = useState('mood');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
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

  // Auth Submit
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
  };

  const handleLogout = () => {
    localStorage.removeItem('watchlist_user');
    setCurrentUser(null);
  };

  // Add Title
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setAddSuccess(false);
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
      setAddSuccess(true);
      fetchWatchlist();
      setTimeout(() => setAddSuccess(false), 3000);
    } finally {
      setSubmitting(false);
    }
  };

  // Update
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

  // Delete
  const handleDelete = async (id) => {
    await fetch(`${API_URL}/watchlist/${id}`, { method: 'DELETE' });
    fetchWatchlist();
  };

  // Restore Dropped
  const handleRestore = async (item) => {
    await fetch(`${API_URL}/watchlist/${item.watchlist_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Planning to Watch',
        rating: item.rating,
        review: item.review,
      }),
    });
    fetchWatchlist();
  };

  // AI Feature Handler
  const handleRunAi = async (customPrompt) => {
    const input = customPrompt || aiPrompt;
    setAiLoading(true);
    setAiResult('');

    let promptPayload = input;
    if (aiTool === 'marathon') {
      promptPayload = `Curate a Double-Feature Movie Marathon from my unwatched list. Pair two complementary titles together around the theme: "${input || 'Unforgettable Night'}". Explain why they pair perfectly.`;
    } else if (aiTool === 'roast') {
      promptPayload = 'Act as an honest movie critic. Roast my unwatched watchlist with playful wit, name the exact title I have been procrastinating watching the most, and give me a compelling reason why I must watch it right now.';
    }

    try {
      const res = await fetch(`${API_URL}/ai/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: promptPayload }),
      });
      const data = await res.json();
      setAiResult(data.recommendation);
    } catch {
      setAiResult('AI service is temporarily busy. Please retry in a moment.');
    } finally {
      setAiLoading(false);
    }
  };

  // ==========================================
  // VIEW: AUTH SCREEN (LIGHT ONION PINK + DARK PLUM)
  // ==========================================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f8eaee] via-[#fcf5f7] to-[#ffffff] text-[#2d0f19] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden font-sans">
        {/* Soft Onion Pink Glows */}
        <div className="absolute -top-32 left-1/4 w-[550px] h-[400px] bg-[#e8bcc7]/30 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-[550px] h-[400px] bg-[#dfa8b6]/35 rounded-full blur-[140px] pointer-events-none" />

        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Column: Visual Showcase */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#360e1c] p-[2px] shadow-lg shadow-[#360e1c]/15">
                <div className="w-full h-full bg-[#360e1c] rounded-[14px] flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#f5d0da]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 6.75A2.75 2.75 0 016.75 4h10.5A2.75 2.75 0 0120 6.75v10.5A2.75 2.75 0 0117.25 20H6.75A2.75 2.75 0 014 17.25V6.75zM10.5 8.5v7l5.5-3.5-5.5-3.5z" />
                  </svg>
                </div>
              </div>
              <span className="text-xl font-extrabold tracking-tight text-[#2d0f19]">Watchlist Studio</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl font-extrabold text-[#230913] tracking-tight leading-tight">
                Stop scrolling.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#5a172c] via-[#8c2a47] to-[#360e1c]">
                  Start watching.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-[#613645] font-normal leading-relaxed max-w-xl">
                Turn endless browsing into your ultimate curated cinema vault. Organize films, track binge queues, and discover your next favorite frame.
              </p>
            </div>

            {/* Feature Bullets with dark plum detailing */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3.5 bg-white/90 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-2xl">🍿</span>
                <div>
                  <h4 className="text-sm font-bold text-[#230913]">Zero Decision Fatigue</h4>
                  <p className="text-xs text-[#6e4453] mt-0.5">Instant mood-based picks, double-feature marathons, and AI backlog analysis.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/90 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-2xl">🎬</span>
                <div>
                  <h4 className="text-sm font-bold text-[#230913]">All-in-One Catalog</h4>
                  <p className="text-xs text-[#6e4453] mt-0.5">Dedicated shelves for Movies, TV Shows, and Anime with custom scores and personal notes.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/90 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-2xl">📊</span>
                <div>
                  <h4 className="text-sm font-bold text-[#230913]">Dedicated Dropped Archive</h4>
                  <p className="text-xs text-[#6e4453] mt-0.5">Keep unfinished titles archived separately with one-click restoration anytime.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Auth Card */}
          <div className="lg:col-span-5 bg-white/95 border border-[#e2b7c2] rounded-3xl p-8 backdrop-blur-xl shadow-xl shadow-[#360e1c]/10">
            <div className="flex bg-[#fbf0f3] p-1 rounded-xl border border-[#eed0d7] mb-6">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-[#360e1c] text-white shadow-sm'
                    : 'text-[#6e4453] hover:text-[#230913]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('signup'); setAuthError(''); }}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-[#360e1c] text-white shadow-sm'
                    : 'text-[#6e4453] hover:text-[#230913]'
                }`}
              >
                Create Account
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-[#faeaee] border border-[#e5aebc] text-[#821935] text-xs font-medium">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Alex Johnson"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] placeholder-[#9c7582] focus:outline-none focus:border-[#360e1c] transition"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] placeholder-[#9c7582] focus:outline-none focus:border-[#360e1c] transition"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] placeholder-[#9c7582] focus:outline-none focus:border-[#360e1c] transition"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#360e1c] hover:bg-[#481427] text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-[#360e1c]/25 transition cursor-pointer mt-2"
              >
                {authMode === 'login' ? 'Sign In to Studio' : 'Create Account & Enter'}
              </button>
            </form>

            <p className="text-center text-[11px] text-[#875d6b] mt-6 font-medium">
              Connected to Live Supabase DB & Render API
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Active / Dropped separation
  const activeItems = items.filter((i) => i.status !== 'Dropped');
  const droppedItems = items.filter((i) => i.status === 'Dropped');

  // Stats
  const watchedCount = items.filter((i) => i.status === 'Watched').length;
  const planningCount = items.filter((i) => i.status === 'Planning to Watch').length;
  const ratedItems = items.filter((i) => i.rating);
  const avgRating = ratedItems.length
    ? (ratedItems.reduce((sum, i) => sum + i.rating, 0) / ratedItems.length).toFixed(1)
    : '—';

  // Filtered Library
  const filteredActive = activeItems.filter((item) => {
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.genre.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'All' || item.type === filterType;
    const matchStatus = filterStatus === 'All' || item.status === filterStatus;
    return matchSearch && matchType && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8eaee] via-[#fcf5f7] to-[#ffffff] text-[#2d0f19] selection:bg-[#ebd0d7] selection:text-[#360e1c] font-sans relative overflow-x-hidden">
      {/* Background Soft Onion Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/4 w-[650px] h-[450px] bg-[#e8bcc7]/25 rounded-full blur-[150px]" />
        <div className="absolute top-96 right-10 w-[550px] h-[400px] bg-[#dfa8b6]/25 rounded-full blur-[160px]" />
        <div className="absolute bottom-20 left-10 w-[550px] h-[350px] bg-[#f2d0d8]/30 rounded-full blur-[160px]" />
      </div>

      {/* Top Header & Page Navigation with Dark Tone Detailing */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/85 border-b border-[#e6bcc6] shadow-xs">
        <div className="max-w-6xl mx-auto px-5 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#360e1c] p-[2px] shadow-sm shadow-[#360e1c]/15">
              <div className="w-full h-full bg-[#360e1c] rounded-[14px] flex items-center justify-center">
                <svg className="w-6 h-6 text-[#f5d0da]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 6.75A2.75 2.75 0 016.75 4h10.5A2.75 2.75 0 0120 6.75v10.5A2.75 2.75 0 0117.25 20H6.75A2.75 2.75 0 014 17.25V6.75zM10.5 8.5v7l5.5-3.5-5.5-3.5z" />
                </svg>
              </div>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#230913]">
                Watchlist Studio
              </h1>
              <p className="text-xs text-[#704655] font-medium">Personal Cinema & Anime Collection</p>
            </div>
          </div>

          {/* User Badge & Sign Out */}
          <div className="flex items-center gap-2 bg-[#fbf0f3] border border-[#e5b7c2] px-3 py-1.5 rounded-xl">
            <div className="w-7 h-7 rounded-lg bg-[#360e1c] text-[#faeaee] font-bold text-xs flex items-center justify-center shadow-xs">
              {currentUser.avatar}
            </div>
            <span className="text-xs font-bold text-[#230913] hidden sm:inline">
              {currentUser.name}
            </span>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="text-[11px] text-[#704655] hover:text-[#9e1c3a] transition ml-1 cursor-pointer font-semibold"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Primary Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-5 flex gap-2 border-t border-[#f0cbd3] py-2.5 overflow-x-auto">
          <button
            onClick={() => setActivePage('library')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'library'
                ? 'bg-[#360e1c] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            🎬 Watchlist ({activeItems.length})
          </button>

          <button
            onClick={() => setActivePage('add')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'add'
                ? 'bg-[#360e1c] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            ➕ Add Title
          </button>

          <button
            onClick={() => setActivePage('dropped')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'dropped'
                ? 'bg-[#8a1a36] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            🚫 Dropped List ({droppedItems.length})
          </button>

          <button
            onClick={() => setActivePage('ai')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'ai'
                ? 'bg-[#52172a] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            ✨ CineAI Studio (3 Tools)
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-7 relative z-10">
        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-xl bg-[#faeaee] border border-[#e5aebc] flex items-center justify-between shadow-xs">
            <span className="text-sm text-[#821935] font-medium">{error}</span>
            <button onClick={fetchWatchlist} className="bg-[#360e1c] hover:bg-[#481427] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition">
              Retry Connection
            </button>
          </div>
        )}

        {/* ==========================================
            PAGE 1: MAIN WATCHLIST LIBRARY
        ========================================== */}
        {activePage === 'library' && (
          <div className="space-y-7">
            {/* Analytics Cards with dark plum borders & headings */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#704655] uppercase tracking-wider">Active Queue</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#230913] tracking-tight">{activeItems.length}</span>
                  <span className="text-xs text-[#704655] font-medium">Titles</span>
                </div>
              </div>

              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#1e582a] uppercase tracking-wider">Watched</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#1e582a] tracking-tight">{watchedCount}</span>
                  <span className="text-xs text-[#704655] font-medium">Completed</span>
                </div>
              </div>

              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#7a1c38] uppercase tracking-wider">Up Next</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#7a1c38] tracking-tight">{planningCount}</span>
                  <span className="text-xs text-[#704655] font-medium">Backlog</span>
                </div>
              </div>

              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#5c152a] uppercase tracking-wider">Average Rating</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#5c152a] tracking-tight">{avgRating}</span>
                  <span className="text-xs text-[#704655] font-medium">/ 10</span>
                </div>
              </div>
            </section>

            {/* Filter & Search Bar */}
            <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/95 border border-[#e8c6ce] p-3 rounded-2xl shadow-xs">
              <div className="flex flex-wrap gap-1 bg-[#fbf0f3] p-1 rounded-xl border border-[#eed0d7]">
                {['All', 'Planning to Watch', 'Watched'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterStatus(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      filterStatus === tab
                        ? 'bg-[#360e1c] text-white shadow-xs'
                        : 'text-[#6e4453] hover:text-[#230913]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="flex gap-2.5">
                <div className="relative flex-1 md:w-64">
                  <input
                    placeholder="Search title, genre..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl pl-9 pr-3 py-2 text-xs text-[#230913] placeholder-[#9c7582] focus:outline-none focus:border-[#360e1c]"
                  />
                  <svg className="w-4 h-4 text-[#9c7582] absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 11 0 115 11a6 11 0 0112 0z" />
                  </svg>
                </div>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="bg-[#fdf8fa] border border-[#e4b5bf] text-[#4a1827] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#360e1c] font-medium"
                >
                  <option value="All">All Formats</option>
                  <option value="Movie">Movie</option>
                  <option value="Show">Show</option>
                  <option value="Anime">Anime</option>
                </select>
              </div>
            </section>

            {/* Watchlist Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-52 rounded-2xl bg-white/70 border border-[#e8c6ce] animate-pulse p-5" />
                ))}
              </div>
            ) : filteredActive.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-[#e4b5bf] rounded-3xl bg-white/60">
                <h3 className="text-base font-bold text-[#230913]">No active titles found</h3>
                <p className="text-xs text-[#704655] mt-1 max-w-sm mx-auto">
                  Click the Add Title tab above to start populating your cinema collection.
                </p>
                <button
                  onClick={() => setActivePage('add')}
                  className="mt-4 bg-[#360e1c] hover:bg-[#481427] text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                >
                  + Add Your First Title
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredActive.map((item) => {
                  const statusCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG['Planning to Watch'];
                  const typeBadge = TYPE_BADGES[item.type] || TYPE_BADGES['Movie'];

                  return (
                    <article
                      key={item.watchlist_id}
                      className="group relative bg-white border border-[#e8c6ce] hover:border-[#360e1c] rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#360e1c]/8"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border uppercase tracking-wider ${typeBadge}`}>
                            {item.type}
                          </span>
                          {item.rating ? (
                            <div className="flex items-center gap-1 bg-[#faebef] border border-[#e8bcc7] px-2 py-0.5 rounded-lg text-[#5c152a] font-extrabold text-xs">
                              <span>★</span>
                              <span>{item.rating}/10</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#9c7582] font-medium italic">Unrated</span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-[#230913] group-hover:text-[#5c152a] transition-colors leading-snug">
                          {item.title}
                        </h3>

                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-[#542031] bg-[#faf0f3] border border-[#eed0d7] px-2.5 py-0.5 rounded-md font-medium">
                            {item.genre}
                          </span>
                          <div className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${statusCfg.bg}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                            {item.status}
                          </div>
                        </div>

                        {item.review && (
                          <p className="mt-3.5 text-xs text-[#542031] bg-[#fdf7f9] border border-[#f0d5db] rounded-xl p-3 leading-relaxed italic line-clamp-3">
                            “{item.review}”
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#f2d5dc] text-xs">
                        <span className="text-[10px] text-[#9c7582] font-mono">
                          ID #{item.watchlist_id}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setEditing(item)}
                            className="text-[#5c152a] hover:text-[#230913] font-semibold transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item.watchlist_id)}
                            className="text-[#9c7582] hover:text-[#9e1c3a] font-semibold transition cursor-pointer"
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
          </div>
        )}

        {/* ==========================================
            PAGE 2: DEDICATED ADD TITLE PAGE
        ========================================== */}
        {activePage === 'add' && (
          <div className="max-w-2xl mx-auto bg-white border border-[#e2b7c2] rounded-3xl p-8 shadow-xl shadow-[#360e1c]/8">
            <div className="border-b border-[#f0cbd3] pb-4 mb-6">
              <h2 className="text-2xl font-extrabold text-[#230913]">Add New Title</h2>
              <p className="text-xs text-[#704655] mt-1 font-medium">
                Save a movie, TV series, or anime directly to your live Supabase database.
              </p>
            </div>

            {addSuccess && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#edf6ee] border border-[#c0e3c5] text-[#1b4d24] text-xs font-bold flex items-center justify-between">
                <span>✓ Successfully saved to your watchlist!</span>
                <button onClick={() => setActivePage('library')} className="underline text-[#1b4d24]">
                  View in Library →
                </button>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Title Name</label>
                <input
                  required
                  placeholder="e.g. Interstellar, Severance, Jujutsu Kaisen"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Category</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913] font-medium"
                  >
                    <option>Movie</option>
                    <option>Show</option>
                    <option>Anime</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Genre</label>
                  <input
                    placeholder="e.g. Sci-Fi, Psychological Thriller"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Initial Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913] font-medium"
                  >
                    <option>Planning to Watch</option>
                    <option>Watched</option>
                    <option>Dropped</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Rating (1–10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    placeholder="Optional score"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Personal Notes or Review</label>
                <textarea
                  rows="3"
                  placeholder="What caught your interest or what did you think of the story?"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-[#360e1c] hover:bg-[#481427] text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-[#360e1c]/25 transition cursor-pointer"
                >
                  {submitting ? 'Saving to Database...' : '+ Add to Collection'}
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('library')}
                  className="px-5 bg-[#faf0f3] hover:bg-[#f3e1e6] text-[#4a1827] py-3.5 rounded-xl text-sm font-semibold cursor-pointer transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ==========================================
            PAGE 3: DEDICATED DROPPED LIST
        ========================================== */}
        {activePage === 'dropped' && (
          <div className="space-y-6">
            <div className="bg-[#fcf0f2] border border-[#e5aebc] p-5 rounded-2xl">
              <h2 className="text-xl font-bold text-[#731f2d] flex items-center gap-2">
                <span>🚫</span> Dropped Archive
              </h2>
              <p className="text-xs text-[#731f2d] mt-1 font-medium">
                Titles you decided not to finish. You can keep personal notes on why, or restore them back to your active watchlist with a single click.
              </p>
            </div>

            {droppedItems.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-[#e4b5bf] rounded-3xl bg-white/60">
                <p className="text-[#704655] text-sm">No dropped titles in your archive.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {droppedItems.map((item) => (
                  <article
                    key={item.watchlist_id}
                    className="bg-white border border-[#f0c2ca] rounded-2xl p-5 flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#fcf0f2] text-[#731f2d] border border-[#f0c2ca]">
                          {item.type}
                        </span>
                        <span className="text-xs text-[#704655] font-medium">{item.genre}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#230913] mt-1">{item.title}</h3>
                      {item.review && (
                        <p className="text-xs text-[#542031] mt-2 italic bg-[#fdf7f9] p-2.5 rounded-xl border border-[#f0d5db]">
                          “{item.review}”
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-4 mt-4 border-t border-[#f2d5dc]">
                      <button
                        onClick={() => handleRestore(item)}
                        className="flex-1 bg-[#edf6ee] hover:bg-[#dff0e1] border border-[#c0e3c5] text-[#1b4d24] text-xs font-bold py-2 rounded-xl transition cursor-pointer"
                      >
                        ↺ Restore to Watchlist
                      </button>
                      <button
                        onClick={() => handleDelete(item.watchlist_id)}
                        className="text-xs text-[#9c7582] hover:text-[#9e1c3a] py-2 px-3 font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==========================================
            PAGE 4: CINEAI STUDIO (3 TOOLS)
        ========================================== */}
        {activePage === 'ai' && (
          <div className="space-y-6">
            {/* Tool Selector Tabs with dark plum outlines & active states */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => { setAiTool('mood'); setAiResult(''); }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  aiTool === 'mood'
                    ? 'bg-[#360e1c] text-white shadow-md'
                    : 'bg-white border-[#e8c6ce] hover:bg-[#faf0f3]'
                }`}
              >
                <span className="text-xl">🎯</span>
                <h4 className={`text-sm font-bold mt-1 ${aiTool === 'mood' ? 'text-white' : 'text-[#230913]'}`}>
                  1. CineMood Matcher
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'mood' ? 'text-[#f5d0da]' : 'text-[#704655]'}`}>
                  Find a title tailored to your exact mood.
                </p>
              </button>

              <button
                onClick={() => { setAiTool('marathon'); setAiResult(''); }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  aiTool === 'marathon'
                    ? 'bg-[#360e1c] text-white shadow-md'
                    : 'bg-white border-[#e8c6ce] hover:bg-[#faf0f3]'
                }`}
              >
                <span className="text-xl">🍿</span>
                <h4 className={`text-sm font-bold mt-1 ${aiTool === 'marathon' ? 'text-white' : 'text-[#230913]'}`}>
                  2. Double-Feature Marathon
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'marathon' ? 'text-[#f5d0da]' : 'text-[#704655]'}`}>
                  Pairs 2 queue titles into a themed night.
                </p>
              </button>

              <button
                onClick={() => { setAiTool('roast'); setAiResult(''); }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  aiTool === 'roast'
                    ? 'bg-[#8a1a36] text-white shadow-md'
                    : 'bg-white border-[#e8c6ce] hover:bg-[#faf0f3]'
                }`}
              >
                <span className="text-xl">🌶️</span>
                <h4 className={`text-sm font-bold mt-1 ${aiTool === 'roast' ? 'text-white' : 'text-[#230913]'}`}>
                  3. Backlog Roast & Verdict
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'roast' ? 'text-[#fcdbe2]' : 'text-[#704655]'}`}>
                  Witty critic review of your unwatched queue.
                </p>
              </button>
            </div>

            {/* AI Control Box */}
            <div className="bg-white border border-[#e2b7c2] rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#360e1c]/8">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#230913]">
                  {aiTool === 'mood' && '✨ CineMood Matcher'}
                  {aiTool === 'marathon' && '🍿 Double-Feature Marathon Generator'}
                  {aiTool === 'roast' && '🌶️ AI Taste Roast & Critic Verdict'}
                </h3>
                <p className="text-xs text-[#704655] mt-0.5 font-medium">
                  {aiTool === 'mood' && 'Describe what you feel like watching, and AI will evaluate your queue.'}
                  {aiTool === 'marathon' && 'Enter a theme (e.g., "mind games", "adrenaline rush") to get 2 matching titles.'}
                  {aiTool === 'roast' && 'AI examines your entire queue to humorously call out what you have delayed watching.'}
                </p>
              </div>

              {/* Preset Chips */}
              {aiTool === 'mood' && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {MOOD_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => { setAiPrompt(p); handleRunAi(p); }}
                      className="text-[11px] font-semibold bg-[#fbf0f3] hover:bg-[#faeaee] border border-[#e8bcc7] text-[#4a1827] px-3 py-1.5 rounded-full transition cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}

              {aiTool !== 'roast' ? (
                <form
                  onSubmit={(e) => { e.preventDefault(); handleRunAi(); }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={
                      aiTool === 'mood'
                        ? 'Describe your vibe... (e.g., twisty mystery under 2 hours)'
                        : 'Enter a theme... (e.g., dystopian sci-fi marathon)'
                    }
                    className="flex-1 bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c] font-medium"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="bg-[#360e1c] hover:bg-[#481427] disabled:opacity-50 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md shadow-[#360e1c]/25 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {aiLoading ? 'Analyzing...' : 'Generate Match'}
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleRunAi('Roast my queue')}
                  className="w-full bg-[#8a1a36] hover:bg-[#9e1c3a] text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-[#8a1a36]/25 transition cursor-pointer"
                >
                  {aiLoading ? 'Analyzing Queue & Writing Roast...' : "🔥 Roast My Watchlist & Pick Tonight's Title"}
                </button>
              )}

              {/* AI Result Card */}
              {aiResult && (
                <div className="mt-5 p-5 rounded-2xl bg-[#faf0f3] border border-[#e8bcc7] text-sm text-[#2d0f19] flex items-start gap-3.5 shadow-xs">
                  <span className="text-2xl">
                    {aiTool === 'mood' ? '🎯' : aiTool === 'marathon' ? '🍿' : '🎭'}
                  </span>
                  <div className="flex-1 leading-relaxed font-medium whitespace-pre-line">
                    {aiResult}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#230913]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdate}
            className="bg-white border border-[#e2b7c2] rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="border-b border-[#f0cbd3] pb-3">
              <h3 className="text-base font-bold text-[#230913]">Update Entry</h3>
              <p className="text-xs text-[#5c152a] font-semibold mt-0.5">{editing.title}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Watch Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3.5 py-2.5 text-sm text-[#230913] font-medium"
                >
                  <option>Planning to Watch</option>
                  <option>Watched</option>
                  <option>Dropped</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Rating (1–10)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="Rate 1 to 10"
                  value={editing.rating || ''}
                  onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3.5 py-2.5 text-sm text-[#230913]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Review</label>
                <textarea
                  rows="3"
                  placeholder="Add your thoughts or review..."
                  value={editing.review || ''}
                  onChange={(e) => setEditing({ ...editing, review: e.target.value })}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3.5 py-2.5 text-sm text-[#230913]"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 bg-[#360e1c] hover:bg-[#481427] text-white font-bold py-2.5 rounded-xl text-sm shadow-xs transition cursor-pointer"
              >
                Update
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 bg-[#faf0f3] hover:bg-[#f3e1e6] text-[#4a1827] py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition"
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
