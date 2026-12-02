import { useEffect, useState } from 'react';

const API_URL = 'https://watchlist-manager-st6l.onrender.com';

const TYPE_BADGES = {
  Movie: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Show: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  Anime: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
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
    bg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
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
      setError('Backend service is spinning up (~30s). Click retry shortly.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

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
      setAiPick('AI service is temporarily busy. Please retry.');
    } finally {
      setAiLoading(false);
    }
  };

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
    <div className="min-h-screen bg-[#070709] text-zinc-100 selection:bg-amber-500 selection:text-zinc-950 font-sans relative overflow-x-hidden">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/4 w-[600px] h-[400px] bg-indigo-600/15 rounded-full blur-[140px]" />
        <div className="absolute top-80 right-10 w-[500px] h-[350px] bg-amber-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-20 left-10 w-[500px] h-[300px] bg-fuchsia-600/10 rounded-full blur-[150px]" />
      </div>

      {/* Header Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#070709]/80 border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-5 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-300 p-[1px] shadow-lg shadow-amber-500/20">
              <div className="w-full h-full bg-zinc-950 rounded-[11px] flex items-center justify-center">
                <svg className="w-5 h-5 text-amber-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 6.75A2.75 2.75 0 016.75 4h10.5A2.75 2.75 0 0120 6.75v10.5A2.75 2.75 0 0117.25 20H6.75A2.75 2.75 0 014 17.25V6.75zM10.5 8.5v7l5.5-3.5-5.5-3.5z" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">Watchlist Studio</h1>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Live DB
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-medium">3-Tier Movie, Show & Anime Tracker</p>
            </div>
          </div>

          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-bold text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-200 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Title
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-7 relative z-10">
        {/* Analytics & Progress Row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md">
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Total Collection</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-white tracking-tight">{items.length}</span>
              <span className="text-xs text-zinc-500">Titles</span>
            </div>
            <div className="mt-3 w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-amber-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${Math.min(items.length * 10, 100)}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md">
            <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider">Completed</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-emerald-300 tracking-tight">{watchedCount}</span>
              <span className="text-xs text-zinc-400 font-semibold">{progressPercent}% rate</span>
            </div>
            <div className="mt-3 w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-emerald-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md">
            <span className="text-xs font-medium text-cyan-400 uppercase tracking-wider">Up Next</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-cyan-300 tracking-tight">{planningCount}</span>
              <span className="text-xs text-zinc-500">{droppedCount} dropped</span>
            </div>
            <div className="mt-3 w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
              <div className="bg-cyan-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${items.length ? (planningCount / items.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/[0.08] p-4 rounded-2xl backdrop-blur-md">
            <span className="text-xs font-medium text-amber-400 uppercase tracking-wider">Average Score</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-amber-300 tracking-tight">{avgRating}</span>
              <span className="text-xs text-zinc-500">out of 10</span>
            </div>
            <div className="mt-3 w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-amber-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${avgRating !== '—' ? (Number(avgRating) / 10) * 100 : 0}%` }}
              />
            </div>
          </div>
        </section>

        {/* AI CineMood Recommender */}
        <section className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/50 via-zinc-950 to-[#0d0d12] p-6 shadow-2xl shadow-indigo-950/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                ✨
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Gemini CineAI Recommendation Engine</h2>
                <p className="text-xs text-zinc-400">Describe what you feel like watching, and AI will pick the best title from your backlog.</p>
              </div>
            </div>

            {/* Quick Mood Chips */}
            <div className="flex flex-wrap gap-1.5">
              {MOOD_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setMood(p.query);
                    triggerAi(p.query);
                  }}
                  className="text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] hover:border-indigo-400/50 text-zinc-300 hover:text-white px-2.5 py-1 rounded-full transition cursor-pointer"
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
                className="w-full bg-black/40 border border-white/[0.12] rounded-xl pl-4 pr-10 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-400 transition"
              />
              {mood && (
                <button
                  type="button"
                  onClick={() => setMood('')}
                  className="absolute right-3 top-3 text-zinc-500 hover:text-zinc-300 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={aiLoading}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing Queue...
                </>
              ) : (
                'Find Match'
              )}
            </button>
          </form>

          {aiPick && (
            <div className="mt-4 p-4 rounded-xl bg-indigo-900/30 border border-indigo-500/40 backdrop-blur-md text-sm text-indigo-100 flex items-start gap-3">
              <span className="text-xl">🎯</span>
              <div className="flex-1 leading-relaxed">{aiPick}</div>
            </div>
          )}
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/[0.03] border border-white/[0.07] p-3 rounded-2xl backdrop-blur-sm">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1 bg-black/40 p-1 rounded-xl border border-white/[0.06]">
            {['All', 'Planning to Watch', 'Watched', 'Dropped'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filterStatus === tab
                    ? 'bg-amber-400 text-zinc-950 shadow-md'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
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

          {/* Search + Category Dropdown */}
          <div className="flex gap-2.5">
            <div className="relative flex-1 md:w-64">
              <input
                placeholder="Search title, genre..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-black/40 border border-white/[0.1] rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400"
              />
              <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 11 0 115 11a6 11 0 0112 0z" />
              </svg>
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-black/40 border border-white/[0.1] text-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
            >
              <option value="All">All Formats</option>
              <option value="Movie">Movie</option>
              <option value="Show">Show</option>
              <option value="Anime">Anime</option>
            </select>
          </div>
        </section>

        {/* Content Section */}
        {error && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
            <span className="text-sm text-amber-200 font-medium">{error}</span>
            <button onClick={fetchWatchlist} className="bg-amber-400 text-zinc-950 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
              Retry Connection
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-52 rounded-2xl bg-white/[0.02] border border-white/[0.05] animate-pulse p-5 space-y-4">
                <div className="h-4 bg-white/[0.08] rounded-md w-3/4" />
                <div className="h-3 bg-white/[0.05] rounded-md w-1/2" />
                <div className="h-16 bg-white/[0.03] rounded-md w-full" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/[0.1] rounded-3xl bg-white/[0.01]">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-xl mb-3">
              🎬
            </div>
            <h3 className="text-base font-semibold text-white">No titles in this view</h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              Start building your personal watchlist library by adding movies, shows, or animes.
            </p>
            <button
              onClick={() => setShowAdd(true)}
              className="mt-4 bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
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
                  className="group relative bg-gradient-to-b from-white/[0.05] to-white/[0.01] hover:from-white/[0.08] hover:to-white/[0.03] border border-white/[0.08] hover:border-amber-500/40 rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/5 backdrop-blur-md"
                >
                  <div>
                    {/* Top row: Format & Rating */}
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
                        <span className="text-[11px] text-zinc-500 font-medium italic">Unrated</span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors leading-snug">
                      {item.title}
                    </h3>

                    {/* Genre & Status */}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-zinc-400 bg-white/[0.04] border border-white/[0.06] px-2.5 py-0.5 rounded-md font-medium">
                        {item.genre}
                      </span>
                      <div className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${statusCfg.bg}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                        {item.status}
                      </div>
                    </div>

                    {/* Review Snippet */}
                    {item.review ? (
                      <p className="mt-3.5 text-xs text-zinc-300 bg-black/30 border border-white/[0.04] rounded-xl p-3 leading-relaxed italic line-clamp-3">
                        “{item.review}”
                      </p>
                    ) : (
                      <div className="h-4" />
                    )}
                  </div>

                  {/* Actions Footer */}
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/[0.06] text-xs">
                    <span className="text-[10px] text-zinc-500 font-mono">
                      #{item.watchlist_id}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setEditing(item)}
                        className="text-zinc-400 hover:text-white font-medium transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.watchlist_id)}
                        className="text-zinc-500 hover:text-rose-400 font-medium transition cursor-pointer"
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
            className="bg-[#0f0f14] border border-white/[0.12] rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl relative"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Add to Watchlist</h3>
                <p className="text-xs text-zinc-400">Save a new movie, show, or anime to your personal library.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full bg-white/[0.06] text-zinc-400 hover:text-white flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Title</label>
                <input
                  required
                  placeholder="e.g. Interstellar, Breaking Bad, Jujutsu Kaisen"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3 py-2 text-sm text-zinc-200"
                  >
                    <option>Movie</option>
                    <option>Show</option>
                    <option>Anime</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Genre</label>
                  <input
                    placeholder="e.g. Sci-Fi, Thriller"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3 py-2 text-sm text-zinc-200"
                  >
                    <option>Planning to Watch</option>
                    <option>Watched</option>
                    <option>Dropped</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Rating (1–10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    placeholder="Optional"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Personal Review / Notes</label>
                <textarea
                  rows="3"
                  placeholder="What makes this special or why do you want to watch it?"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold py-3 rounded-xl text-sm shadow-lg shadow-amber-400/20 transition cursor-pointer"
              >
                {submitting ? 'Saving to Supabase...' : 'Save Title'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-5 bg-white/[0.08] hover:bg-white/[0.12] text-zinc-300 py-3 rounded-xl text-sm font-semibold cursor-pointer"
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
            className="bg-[#0f0f14] border border-white/[0.12] rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-bold text-white">Update Entry</h3>
              <p className="text-xs text-amber-400 font-medium mt-0.5">{editing.title}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Watch Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white"
                >
                  <option>Planning to Watch</option>
                  <option>Watched</option>
                  <option>Dropped</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Rating (1–10)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="Rate 1 to 10"
                  value={editing.rating || ''}
                  onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
                  className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1">Review</label>
                <textarea
                  rows="3"
                  placeholder="Add your thoughts or review..."
                  value={editing.review || ''}
                  onChange={(e) => setEditing({ ...editing, review: e.target.value })}
                  className="w-full bg-black/50 border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                Update
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 bg-white/[0.08] hover:bg-white/[0.12] text-zinc-300 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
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
