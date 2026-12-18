import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import ConsultantCard from '../components/ConsultantCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DirectoryPage() {
  const { meta } = useAuth();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [topBanner, setTopBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  const filters = {
    q: searchParams.get('q') || '',
    subcategory: searchParams.get('subcategory') || '',
    subSubcategory: searchParams.get('subSubcategory') || '',
    budgetBracket: searchParams.get('budgetBracket') || '',
    tier: searchParams.get('tier') || '',
    language: searchParams.get('language') || '',
    country: searchParams.get('country') || '',
    availability: searchParams.get('availability') || '',
    sort: searchParams.get('sort') || 'tier_desc',
  };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'subcategory') next.delete('subSubcategory');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  useEffect(() => {
    let active = true;
    async function loadDirectory() {
      setLoading(true);
      try {
        const [dirRes, showRes] = await Promise.all([
          axiosClient.get('/consultants', { params: filters }),
          axiosClient.get('/showcase'),
        ]);
        if (active) {
          setItems(dirRes.items || []);
          setTopBanner((showRes.banners || []).find((b) => b.slot === 'DIRECTORY_TOP') || null);
        }
      } catch (err) {
        if (active && err?.code !== 'BACKEND_OFFLINE') {
          pushToast(formatErrorMessage(err), 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDirectory();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  const categories = meta?.categories || [];
  const activeCategoryNode = categories.find((c) => c.name === filters.subcategory);
  const budgetEntries = Object.entries(meta?.budgetBrackets || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Consultants Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            Filter verified technical consultants by stack, USD hourly bracket, language, timezone, and availability.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 dark:text-neutral-400 tabular-nums">
            {items.length} consultant{items.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {topBanner && (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {topBanner.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-neutral-400">{topBanner.subtitle}</p>
          </div>
          <Link
            to={topBanner.targetUrl}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            {topBanner.ctaLabel}
          </Link>
        </div>
      )}

      {/* Filter Controls */}
      <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => updateFilter('q', e.target.value)}
            placeholder="Keyword, skill, language..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
          />
        </div>

        <select
          value={filters.subcategory}
          onChange={(e) => updateFilter('subcategory', e.target.value)}
          aria-label="Subcategory"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
        >
          <option value="">All Subcategories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>

        <select
          value={filters.subSubcategory}
          onChange={(e) => updateFilter('subSubcategory', e.target.value)}
          disabled={!activeCategoryNode}
          aria-label="Specialization"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white disabled:opacity-50"
        >
          <option value="">All Specializations</option>
          {(activeCategoryNode?.subSubcategories || []).map((sub) => (
            <option key={sub} value={sub}>{sub}</option>
          ))}
        </select>

        <select
          value={filters.budgetBracket}
          onChange={(e) => updateFilter('budgetBracket', e.target.value)}
          aria-label="Hourly budget"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
        >
          <option value="">All Budget Brackets (USD/hr)</option>
          {budgetEntries.map(([key, item]) => (
            <option key={key} value={key}>{item.label}</option>
          ))}
        </select>

        <select
          value={filters.tier}
          onChange={(e) => updateFilter('tier', e.target.value)}
          aria-label="Membership tier"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
        >
          <option value="">All Consultant Tiers</option>
          <option value="EXCLUSIVE">Exclusive Partner</option>
          <option value="PREMIUM">Premium Consultant</option>
          <option value="VERIFIED">Verified Consultant</option>
          <option value="STANDARD">Standard Member</option>
        </select>

        <input
          type="text"
          value={filters.country}
          onChange={(e) => updateFilter('country', e.target.value)}
          placeholder="Country (e.g. India, United States)"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
        />

        <input
          type="text"
          value={filters.language}
          onChange={(e) => updateFilter('language', e.target.value)}
          placeholder="Language spoken (e.g. English, Hindi)"
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={filters.availability}
            onChange={(e) => updateFilter('availability', e.target.value)}
            aria-label="Availability"
            className="px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
          >
            <option value="">Any Availability</option>
            <option value="Available Now">Available Now</option>
            <option value="This Week">This Week</option>
          </select>

          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            aria-label="Sort order"
            className="px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white"
          >
            <option value="tier_desc">Top Tier First</option>
            <option value="newest">Newest</option>
            <option value="projects">Most Projects</option>
            <option value="rate_asc">Lowest Rate</option>
            <option value="rate_desc">Highest Rate</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-48 rounded-xl bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching consultants found
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            Try clearing a filter or run Get Matched so the directory ranks top specialists for your brief.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200"
            >
              Reset Filters
            </button>
            <Link
              to="/get-matched"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              Run Get Matched
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((c) => (
            <ConsultantCard key={c.id} consultant={c} />
          ))}
        </div>
      )}
    </div>
  );
}
