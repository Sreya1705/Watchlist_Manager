import { useEffect, useState } from 'react';

const API_URL = 'https://watchlist-manager-st6l.onrender.com';

const STATUS_STYLES = {
  'Watched': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'Planning to Watch': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Dropped': 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
};

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Add Modal
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Movie');
  const [genre, setGenre] = useState('Drama');
  const [status, setStatus] = useState('Planning to Watch');
  const [rating, setRating] = useState('');
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal
  const [editing, setEditing] = useState(null);

  // Mood Picker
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
      setError('Server is waking up (free tier takes ~30s). Click retry in a moment.');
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
      setGenre('Drama');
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

  const handleAiRecommend = async (e) => {
    e.preventDefault();
    if (!mood.trim()) return;
    setAiLoading(true);
    setAiPick('');
    try {
      const res = await fetch(`${API_URL}/ai/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood }),
      });
      const data = await res.json();
      setAiPick(data.recommendation);
    } catch {
      setAiPick('Could not reach the recommendation service. Try again.');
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
  const ratedItems = items.filter((i) => i.rating);
  const avgRating = ratedItems.length
    ? (ratedItems.reduce((sum, i) => sum + i.rating, 0) / ratedItems.length).toFixed(1)
    : '—';

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-zinc-100 antialiased selection:bg-amber-500/30">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-20 border-b border-zinc-800/80 bg-[#0d0d0f]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-zinc-950 font-black flex items-center justify-center text-sm tracking-tight">
              W
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white leading-none">
                Watchlist
              </h1>
              <p className="text-[11px] text-zinc-500 mt-0.5">Personal Cinema Tracker</p>
            </div>
          </div>

          <button
            onClick={() => setShowAdd(true)}
            className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm px-4 py-2 rounded-lg transition cursor-pointer"
          >
            + Add Title
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-8">
        {/* Stats Row */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Titles', value: items.length },
            { label: 'Watched', value: watchedCount },
            { label: 'Up Next', value: planningCount },
            { label: 'Avg Rating', value: avgRating !== '—' ? `${avgRating} / 10` : '—' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[#141417] border border-zinc-800/80 rounded-xl px-4 py-3.5"
            >
              <p className="text-xs text-zinc-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-semibold text-zinc-100 mt-1 tracking-tight">
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Mood Picker Bar */}
        <section className="bg-[#141417] border border-zinc-800/80 rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">Not sure what to watch tonight?</h2>
              <p className="text-xs text-zinc-500">
                Tell us your mood and we’ll pick the best match from your watchlist.
              </p>
            </div>
          </div>
          <form onSubmit={handleAiRecommend} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="e.g., slow-burn thriller, light comedy, or mind-bending sci-fi..."
              className="flex-1 bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-medium text-sm px-5 py-2.5 rounded-lg transition cursor-pointer"
            >
              {aiLoading ? 'Picking...' : 'Pick for Me'}
            </button>
          </form>
          {aiPick && (
            <div className="mt-3.5 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-sm text-amber-100 leading-relaxed">
              {aiPick}
            </div>
          )}
        </section>

        {/* Tabs + Search Controls */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Planning to Watch', 'Watched', 'Dropped'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterStatus(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  filterStatus === tab
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex gap-2.5">
            <input
              placeholder="Search title or genre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 md:w-56 bg-[#141417] border border-zinc-800 rounded-lg px-3 py-1.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-[#141417] border border-zinc-800 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-600"
            >
              <option value="All">All Types</option>
              <option value="Movie">Movie</option>
              <option value="Show">Show</option>
              <option value="Anime">Anime</option>
            </select>
          </div>
        </section>

        {/* Error / Loading / Empty / Grid */}
        {error && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-center justify-between gap-4">
            <p className="text-sm text-amber-200">{error}</p>
            <button
              onClick={fetchWatchlist}
              className="text-xs font-medium bg-amber-500 text-zinc-950 px-3 py-1.5 rounded-lg"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-[#141417] border border-zinc-800/60 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-zinc-800 rounded-2xl">
            <p className="text-zinc-400 text-sm">No titles match your current view.</p>
            <button
              onClick={() => setShowAdd(true)}
              className="mt-3 text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              + Add your first movie or show
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <article
                key={item.watchlist_id}
                className="group bg-[#141417] hover:bg-[#18181c] border border-zinc-800/80 hover:border-zinc-700 rounded-xl p-5 flex flex-col justify-between transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                        {item.type} · {item.genre}
                      </span>
                      <h3 className="text-base font-semibold text-zinc-100 mt-0.5 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    {item.rating && (
                      <span className="shrink-0 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md">
                        ★ {item.rating}
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full border mb-3 ${
                      STATUS_STYLES[item.status] || STATUS_STYLES['Dropped']
                    }`}
                  >
                    {item.status}
                  </span>

                  {item.review && (
                    <p className="text-sm text-zinc-400 leading-relaxed line-clamp-3 mb-4">
                      “{item.review}”
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800/70 text-xs">
                  <button
                    onClick={() => setEditing(item)}
                    className="text-zinc-400 hover:text-zinc-100 font-medium transition cursor-pointer"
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
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Add Title Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="bg-[#141417] border border-zinc-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Add to Watchlist</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-zinc-500 hover:text-zinc-300 text-lg leading-none"
              >
                ×
              </button>
            </div>

            <div className="space-y-3">
              <input
                required
                placeholder="Title (e.g., Interstellar)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-200"
                >
                  <option>Movie</option>
                  <option>Show</option>
                  <option>Anime</option>
                </select>
                <input
                  placeholder="Genre (e.g., Sci-Fi)"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-200"
                >
                  <option>Planning to Watch</option>
                  <option>Watched</option>
                  <option>Dropped</option>
                </select>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="Rating (1–10)"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <textarea
                rows="3"
                placeholder="Personal notes or review (optional)"
                value={review}
                onChange={(e) => setReview(e.target.value)}
                className="w-full bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-lg text-sm transition"
              >
                {submitting ? 'Saving...' : 'Add Title'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-lg text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdate}
            className="bg-[#141417] border border-zinc-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-semibold text-white">Edit: {editing.title}</h3>
            <select
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value })}
              className="w-full bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-200"
            >
              <option>Planning to Watch</option>
              <option>Watched</option>
              <option>Dropped</option>
            </select>
            <input
              type="number"
              min="1"
              max="10"
              placeholder="Rating (1–10)"
              value={editing.rating || ''}
              onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
              className="w-full bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100"
            />
            <textarea
              rows="3"
              placeholder="Review"
              value={editing.review || ''}
              onChange={(e) => setEditing({ ...editing, review: e.target.value })}
              className="w-full bg-[#0d0d0f] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100"
            />
            <div className="flex gap-2.5">
              <button
                type="submit"
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-lg text-sm"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-lg text-sm"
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
