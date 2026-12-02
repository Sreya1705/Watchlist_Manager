import { useEffect, useState } from 'react';

const API_URL = 'https://watchlist-manager-st6l.onrender.com';

const PLATFORMS = [
  'Netflix',
  'Prime Video',
  'Disney+ Hotstar',
  'JioCinema',
  'Apple TV',
  'SonyLIV',
  'Theaters / Other',
];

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

// Helper: Parse [Platform: X] from review string
function parsePlatformAndNotes(reviewStr) {
  if (!reviewStr) return { platform: 'Netflix', notes: '' };
  const match = reviewStr.match(/\[Platform:\s*([^\]]+)\]/);
  if (match) {
    const platform = match[1].trim();
    const notes = reviewStr.replace(/\[Platform:\s*[^\]]+\]\s*/, '').trim();
    return { platform, notes };
  }
  return { platform: 'Netflix', notes: reviewStr };
}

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

  // App Data & Media Cache (Posters + Runtimes)
  const [items, setItems] = useState([]);
  const [mediaCache, setMediaCache] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPlatform, setFilterPlatform] = useState('All');

  // Add Form State
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Movie');
  const [genre, setGenre] = useState('Sci-Fi');
  const [platform, setPlatform] = useState('Netflix');
  const [status, setStatus] = useState('Planning to Watch');
  const [rating, setRating] = useState('');
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);

  // Edit Modal
  const [editing, setEditing] = useState(null);

  // AI Suite State
  const [aiTool, setAiTool] = useState('time'); // 'time' | 'platform' | 'mood' | 'roast'
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Auto-fetch poster artwork & duration from open registry
  const enrichMedia = async (titleText, itemType) => {
    if (mediaCache[titleText]) return;
    try {
      const entity = itemType === 'Movie' ? 'movie' : 'tvSeason';
      let res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(titleText)}&entity=${entity}&limit=1`
      );
      let data = await res.json();

      if (!data.results || data.results.length === 0) {
        res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(titleText)}&limit=1`
        );
        data = await res.json();
      }

      if (data.results && data.results.length > 0) {
        const item = data.results[0];
        const poster = item.artworkUrl100
          ? item.artworkUrl100.replace('100x100bb', '600x600bb')
          : null;
        const runtimeMin = item.trackTimeMillis
          ? Math.round(item.trackTimeMillis / 60000)
          : null;

        setMediaCache((prev) => ({
          ...prev,
          [titleText]: { poster, runtimeMin },
        }));
      }
    } catch {
      // Fallback gracefully to placeholder
    }
  };

  const fetchWatchlist = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/watchlist`);
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setItems(data);

      // Kick off background poster & runtime discovery
      data.forEach((item) => enrichMedia(item.title, item.type));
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

  // Auth Handling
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

  // Add Title with Serialized Platform Tag
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setAddSuccess(false);

    const serializedReview = `[Platform: ${platform}] ${review.trim()}`;

    try {
      await fetch(`${API_URL}/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          type,
          genre,
          status,
          rating: rating ? Number(rating) : null,
          review: serializedReview,
        }),
      });

      enrichMedia(title.trim(), type);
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
    const updatedReview = `[Platform: ${editing.selectedPlatform || 'Netflix'}] ${editing.customNotes || ''}`;

    await fetch(`${API_URL}/watchlist/${editing.watchlist_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: editing.status,
        rating: editing.rating ? Number(editing.rating) : null,
        review: updatedReview,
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

  // AI Feature Handler (Runtime, Platform & Mood Aware)
  const handleRunAi = async (customPrompt) => {
    const input = customPrompt || aiPrompt;
    setAiLoading(true);
    setAiResult('');

    // Compile active queue summary with runtimes and platforms
    const queueSummary = items
      .filter((i) => i.status === 'Planning to Watch')
      .map((i) => {
        const { platform: plat } = parsePlatformAndNotes(i.review);
        const meta = mediaCache[i.title];
        const dur = meta && meta.runtimeMin ? `${meta.runtimeMin} mins` : 'Standard length';
        return `• "${i.title}" (${i.type}, ${i.genre}, Streams on: ${plat}, Runtime: ~${dur})`;
      })
      .join('\n');

    let promptPayload = '';

    if (aiTool === 'time') {
      promptPayload = `Context of my unwatched watchlist:\n${queueSummary}\n\nTask: I only have ${input || '90 minutes'} to watch something tonight. Look at the runtimes above and recommend the best single title or episodic watch that strictly fits my available time window without running too long. Give the exact runtime and tell me why it fits.`;
    } else if (aiTool === 'platform') {
      promptPayload = `Context of my unwatched watchlist:\n${queueSummary}\n\nTask: I am looking for something streaming on "${input || 'Netflix'}". Pick the highest priority title from my queue available on that service and provide a compelling 2-sentence reason to start it right now.`;
    } else if (aiTool === 'mood') {
      promptPayload = `Context of my unwatched watchlist:\n${queueSummary}\n\nTask: Recommend a title matching this exact mood: "${input || 'atmospheric and thrilling'}". Include where it streams and why the visual tone fits.`;
    } else if (aiTool === 'roast') {
      promptPayload = `Context of my unwatched watchlist:\n${queueSummary}\n\nTask: Act as a sharp, witty cinema critic. Roast the procrastination in my queue, highlight the exact title I have delayed watching despite its high caliber, and order me to stream it tonight with its runtime.`;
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

  // Format minutes to "1h 45m"
  const formatDuration = (mins) => {
    if (!mins) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  // ==========================================
  // VIEW: AUTH SCREEN (ONION PINK + DARK PLUM)
  // ==========================================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f8eaee] via-[#fcf5f7] to-[#ffffff] text-[#2d0f19] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden font-sans">
        <div className="absolute -top-32 left-1/4 w-[550px] h-[400px] bg-[#e8bcc7]/30 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-[550px] h-[400px] bg-[#dfa8b6]/35 rounded-full blur-[140px] pointer-events-none" />

        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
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
                Your visual cinema catalog with auto-fetched posters, exact runtimes, streaming platform tags, and AI-powered recommendations.
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3.5 bg-white/90 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-2xl">⏱️</span>
                <div>
                  <h4 className="text-sm font-bold text-[#230913]">Time-Aware AI Planning</h4>
                  <p className="text-xs text-[#6e4453] mt-0.5">Tell the studio how many minutes you have; AI matches the perfect runtime.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/90 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-2xl">📺</span>
                <div>
                  <h4 className="text-sm font-bold text-[#230913]">Platform Filters & Visual Posters</h4>
                  <p className="text-xs text-[#6e4453] mt-0.5">Filter by Netflix, Prime, Hotstar, and JioCinema with high-res auto-loaded artwork.</p>
                </div>
              </div>
            </div>
          </div>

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
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c]"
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
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c]"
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
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#360e1c] hover:bg-[#481427] text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-[#360e1c]/25 transition cursor-pointer mt-2"
              >
                {authMode === 'login' ? 'Sign In to Studio' : 'Create Account & Enter'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Active / Dropped Lists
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
    const { platform: itemPlatform } = parsePlatformAndNotes(item.review);
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.genre.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'All' || item.type === filterType;
    const matchStatus = filterStatus === 'All' || item.status === filterStatus;
    const matchPlatform = filterPlatform === 'All' || itemPlatform === filterPlatform;
    return matchSearch && matchType && matchStatus && matchPlatform;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8eaee] via-[#fcf5f7] to-[#ffffff] text-[#2d0f19] selection:bg-[#ebd0d7] selection:text-[#360e1c] font-sans relative overflow-x-hidden">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/4 w-[650px] h-[450px] bg-[#e8bcc7]/25 rounded-full blur-[150px]" />
        <div className="absolute top-96 right-10 w-[550px] h-[400px] bg-[#dfa8b6]/25 rounded-full blur-[160px]" />
      </div>

      {/* Header */}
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
              <p className="text-xs text-[#704655] font-medium">Visual Cinema, TV & Anime Tracker</p>
            </div>
          </div>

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

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-5 flex gap-2 border-t border-[#f0cbd3] py-2.5 overflow-x-auto">
          <button
            onClick={() => setActivePage('library')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'library'
                ? 'bg-[#360e1c] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            🎬 Visual Watchlist ({activeItems.length})
          </button>

          <button
            onClick={() => setActivePage('add')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'add'
                ? 'bg-[#360e1c] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            ➕ Add Title & Platform
          </button>

          <button
            onClick={() => setActivePage('dropped')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'dropped'
                ? 'bg-[#8a1a36] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            🚫 Dropped ({droppedItems.length})
          </button>

          <button
            onClick={() => setActivePage('ai')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activePage === 'ai'
                ? 'bg-[#52172a] text-white shadow-xs'
                : 'text-[#6e4453] hover:text-[#230913] hover:bg-[#faeaee]'
            }`}
          >
            ✨ CineAI Suite (Time & Stream Aware)
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-7 relative z-10">
        {error && (
          <div className="p-4 rounded-xl bg-[#faeaee] border border-[#e5aebc] flex items-center justify-between shadow-xs">
            <span className="text-sm text-[#821935] font-medium">{error}</span>
            <button
              onClick={fetchWatchlist}
              className="bg-[#360e1c] hover:bg-[#481427] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* ==========================================
            PAGE 1: VISUAL POSTER WATCHLIST
        ========================================== */}
        {activePage === 'library' && (
          <div className="space-y-7">
            {/* Analytics */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#704655] uppercase tracking-wider">Active Queue</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#230913] tracking-tight">{activeItems.length}</span>
                  <span className="text-xs text-[#704655] font-medium">Titles</span>
                </div>
              </div>

              <div className="bg-white/95 border border-[#e8c6ce] p-4 rounded-2xl shadow-xs">
                <span className="text-xs font-bold text-[#1e582a] uppercase tracking-wider">Completed</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-extrabold text-[#1e582a] tracking-tight">{watchedCount}</span>
                  <span className="text-xs text-[#704655] font-medium">Finished</span>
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

            {/* Filters including Streaming Platform */}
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

              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Search title, genre..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-1.5 text-xs text-[#230913] placeholder-[#9c7582] focus:outline-none focus:border-[#360e1c] w-40 sm:w-48"
                />

                <select
                  value={filterPlatform}
                  onChange={(e) => setFilterPlatform(e.target.value)}
                  className="bg-[#fdf8fa] border border-[#e4b5bf] text-[#4a1827] rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#360e1c] font-medium"
                >
                  <option value="All">All Apps</option>
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="bg-[#fdf8fa] border border-[#e4b5bf] text-[#4a1827] rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#360e1c] font-medium"
                >
                  <option value="All">All Types</option>
                  <option value="Movie">Movie</option>
                  <option value="Show">Show</option>
                  <option value="Anime">Anime</option>
                </select>
              </div>
            </section>

            {/* Poster Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-56 rounded-2xl bg-white/70 border border-[#e8c6ce] animate-pulse p-5" />
                ))}
              </div>
            ) : filteredActive.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-[#e4b5bf] rounded-3xl bg-white/60">
                <h3 className="text-base font-bold text-[#230913]">No active titles found</h3>
                <p className="text-xs text-[#704655] mt-1 max-w-sm mx-auto">
                  Click Add Title above to save your first movie or show with streaming details.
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
                  const { platform: itemPlatform, notes: itemNotes } = parsePlatformAndNotes(item.review);
                  const meta = mediaCache[item.title];
                  const runtimeFormatted = meta ? formatDuration(meta.runtimeMin) : null;

                  return (
                    <article
                      key={item.watchlist_id}
                      className="group relative bg-white border border-[#e8c6ce] hover:border-[#360e1c] rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#360e1c]/8"
                    >
                      <div>
                        {/* Top Flex Layout: Poster on left, details on right */}
                        <div className="flex gap-3.5 items-start">
                          {/* Poster Artwork or Fallback Film Reel */}
                          <div className="w-20 h-28 shrink-0 rounded-xl overflow-hidden bg-[#faeaee] border border-[#e8bcc7] flex items-center justify-center shadow-xs relative">
                            {meta && meta.poster ? (
                              <img
                                src={meta.poster}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                loading="lazy"
                              />
                            ) : (
                              <div className="text-center p-2">
                                <span className="text-2xl block">🎬</span>
                                <span className="text-[10px] font-bold text-[#704655] line-clamp-1 mt-1">
                                  {item.title}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Title & Badges */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${typeBadge}`}>
                                {item.type}
                              </span>
                              {item.rating ? (
                                <span className="text-[11px] font-extrabold text-[#5c152a] bg-[#faebef] border border-[#e8bcc7] px-2 py-0.5 rounded-md">
                                  ★ {item.rating}/10
                                </span>
                              ) : null}
                            </div>

                            <h3 className="text-base font-bold text-[#230913] group-hover:text-[#5c152a] transition-colors leading-snug line-clamp-2">
                              {item.title}
                            </h3>

                            {/* Streaming App & Duration */}
                            <div className="mt-2 space-y-1">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#360e1c]">
                                <span>📺</span>
                                <span className="bg-[#faeaee] border border-[#e8bcc7] px-2 py-0.5 rounded-md text-[10px]">
                                  {itemPlatform}
                                </span>
                              </div>

                              {runtimeFormatted && (
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#704655]">
                                  <span>⏱️</span>
                                  <span>{runtimeFormatted}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Status + Genre pill */}
                        <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[#f7e6eb]">
                          <span className="text-[11px] text-[#542031] bg-[#faf0f3] border border-[#eed0d7] px-2 py-0.5 rounded-md font-medium">
                            {item.genre}
                          </span>
                          <div className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border ${statusCfg.bg}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                            {item.status}
                          </div>
                        </div>

                        {itemNotes && (
                          <p className="mt-2 text-xs text-[#542031] bg-[#fdf7f9] border border-[#f0d5db] rounded-xl p-2.5 leading-relaxed italic line-clamp-2">
                            “{itemNotes}”
                          </p>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#f2d5dc] text-xs">
                        <span className="text-[10px] text-[#9c7582] font-mono">#{item.watchlist_id}</span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => {
                              const parsed = parsePlatformAndNotes(item.review);
                              setEditing({
                                ...item,
                                selectedPlatform: parsed.platform,
                                customNotes: parsed.notes,
                              });
                            }}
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
            PAGE 2: ADD TITLE WITH PLATFORM SELECTOR
        ========================================== */}
        {activePage === 'add' && (
          <div className="max-w-2xl mx-auto bg-white border border-[#e2b7c2] rounded-3xl p-8 shadow-xl shadow-[#360e1c]/8">
            <div className="border-b border-[#f0cbd3] pb-4 mb-6">
              <h2 className="text-2xl font-extrabold text-[#230913]">Add Title to Library</h2>
              <p className="text-xs text-[#704655] mt-1 font-medium">
                Artwork and runtime are auto-detected; choose where you plan to stream it.
              </p>
            </div>

            {addSuccess && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#edf6ee] border border-[#c0e3c5] text-[#1b4d24] text-xs font-bold flex items-center justify-between">
                <span>✓ Successfully saved with poster auto-discovery!</span>
                <button onClick={() => setActivePage('library')} className="underline text-[#1b4d24]">
                  View in Library →
                </button>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">
                  Title Name (Auto-fetches Poster & Runtime)
                </label>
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
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">
                    Available On (Streaming App)
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913] font-bold"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">
                    Format
                  </label>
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
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Genre</label>
                  <input
                    placeholder="e.g. Sci-Fi, Thriller"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3 py-2.5 text-sm text-[#230913]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Status</label>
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
                    placeholder="Optional"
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
                  placeholder="What makes you want to watch this?"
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
                  {submitting ? 'Saving...' : '+ Add to Visual Collection'}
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
            PAGE 3: DROPPED ARCHIVE
        ========================================== */}
        {activePage === 'dropped' && (
          <div className="space-y-6">
            <div className="bg-[#fcf0f2] border border-[#e5aebc] p-5 rounded-2xl">
              <h2 className="text-xl font-bold text-[#731f2d] flex items-center gap-2">
                <span>🚫</span> Dropped Archive
              </h2>
              <p className="text-xs text-[#731f2d] mt-1 font-medium">
                Titles you set aside. Restore them to your active watchlist whenever you are ready.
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
            PAGE 4: CINEAI SUITE (TIME & PLATFORM AWARE)
        ========================================== */}
        {activePage === 'ai' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <button
                onClick={() => { setAiTool('time'); setAiResult(''); }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  aiTool === 'time'
                    ? 'bg-[#360e1c] text-white shadow-md'
                    : 'bg-white border-[#e8c6ce] hover:bg-[#faf0f3]'
                }`}
              >
                <span className="text-xl">⏱️</span>
                <h4 className={`text-sm font-bold mt-1 ${aiTool === 'time' ? 'text-white' : 'text-[#230913]'}`}>
                  1. Time-Crunch
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'time' ? 'text-[#f5d0da]' : 'text-[#704655]'}`}>
                  Match titles to your exact free minutes.
                </p>
              </button>

              <button
                onClick={() => { setAiTool('platform'); setAiResult(''); }}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  aiTool === 'platform'
                    ? 'bg-[#360e1c] text-white shadow-md'
                    : 'bg-white border-[#e8c6ce] hover:bg-[#faf0f3]'
                }`}
              >
                <span className="text-xl">📺</span>
                <h4 className={`text-sm font-bold mt-1 ${aiTool === 'platform' ? 'text-white' : 'text-[#230913]'}`}>
                  2. Platform Hopper
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'platform' ? 'text-[#f5d0da]' : 'text-[#704655]'}`}>
                  Pick only what is on your active app.
                </p>
              </button>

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
                  3. CineMood
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'mood' ? 'text-[#f5d0da]' : 'text-[#704655]'}`}>
                  Vibe match from unwatched backlog.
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
                  4. Backlog Roast
                </h4>
                <p className={`text-[11px] mt-0.5 font-medium ${aiTool === 'roast' ? 'text-[#fcdbe2]' : 'text-[#704655]'}`}>
                  Witty critic verdict on procrastination.
                </p>
              </button>
            </div>

            <div className="bg-white border border-[#e2b7c2] rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#360e1c]/8">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#230913]">
                  {aiTool === 'time' && '⏱️ AI Time-Crunch Watch Planner'}
                  {aiTool === 'platform' && '📺 AI Platform-Specific Curator'}
                  {aiTool === 'mood' && '✨ CineMood Matcher'}
                  {aiTool === 'roast' && '🌶️ AI Taste Roast & Critic Verdict'}
                </h3>
                <p className="text-xs text-[#704655] mt-0.5 font-medium">
                  {aiTool === 'time' && 'Enter your free time (e.g. 90 mins, 45 mins), and AI fits an unwatched movie or episode.'}
                  {aiTool === 'platform' && 'Pick your active streaming service to see what you should stream right now.'}
                  {aiTool === 'mood' && 'Tell AI your exact vibe, and it will scan your unstreamed queue.'}
                  {aiTool === 'roast' && 'AI examines your entire backlog and calls out the exact title you keep delaying.'}
                </p>
              </div>

              {aiTool === 'time' && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {['45 minutes', '90 minutes', '2 hours', '3+ hour epic marathon'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setAiPrompt(t); handleRunAi(t); }}
                      className="text-[11px] font-semibold bg-[#fbf0f3] hover:bg-[#faeaee] border border-[#e8bcc7] text-[#4a1827] px-3 py-1.5 rounded-full transition cursor-pointer"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              {aiTool === 'platform' && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {PLATFORMS.map((p) => (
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
                      aiTool === 'time'
                        ? 'e.g., I have 1 hour 20 minutes before sleeping'
                        : aiTool === 'platform'
                        ? 'e.g., Netflix, Hotstar, or Prime'
                        : 'e.g., twisty sci-fi mystery'
                    }
                    className="flex-1 bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-4 py-3 text-sm text-[#230913] focus:outline-none focus:border-[#360e1c] font-medium"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="bg-[#360e1c] hover:bg-[#481427] disabled:opacity-50 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md shadow-[#360e1c]/25 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {aiLoading ? 'Analyzing Runtimes...' : 'Run CineAI'}
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleRunAi('Roast my queue')}
                  className="w-full bg-[#8a1a36] hover:bg-[#9e1c3a] text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-[#8a1a36]/25 transition cursor-pointer"
                >
                  {aiLoading ? 'Evaluating Queue & Writing Verdict...' : "🔥 Roast My Watchlist & Call Out What I'm Delaying"}
                </button>
              )}

              {aiResult && (
                <div className="mt-5 p-5 rounded-2xl bg-[#faf0f3] border border-[#e8bcc7] text-sm text-[#2d0f19] flex items-start gap-3.5 shadow-xs">
                  <span className="text-2xl">
                    {aiTool === 'time' ? '⏱️' : aiTool === 'platform' ? '📺' : aiTool === 'mood' ? '🎯' : '🌶️'}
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
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Streaming Platform</label>
                <select
                  value={editing.selectedPlatform}
                  onChange={(e) => setEditing({ ...editing, selectedPlatform: e.target.value })}
                  className="w-full bg-[#fdf8fa] border border-[#e4b5bf] rounded-xl px-3.5 py-2.5 text-sm text-[#230913] font-bold"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>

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
                <label className="text-[11px] font-bold text-[#4a1827] uppercase tracking-wider block mb-1">Review Notes</label>
                <textarea
                  rows="3"
                  placeholder="Add your thoughts or review..."
                  value={editing.customNotes || ''}
                  onChange={(e) => setEditing({ ...editing, customNotes: e.target.value })}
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
