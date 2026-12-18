import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import ConsultantCard from '../components/ConsultantCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function HomePage() {
  const { meta } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [showcase, setShowcase] = useState({
    newConsultants: [],
    featuredConsultants: [],
    banners: [],
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [searchSubcategory, setSearchSubcategory] = useState('');
  const [searchBudget, setSearchBudget] = useState('');

  useEffect(() => {
    let active = true;
    async function loadShowcase() {
      try {
        const res = await axiosClient.get('/showcase');
        if (active && res && typeof res === 'object') {
          setShowcase({
            newConsultants: Array.isArray(res.newConsultants) ? res.newConsultants : [],
            featuredConsultants: Array.isArray(res.featuredConsultants) ? res.featuredConsultants : [],
            banners: Array.isArray(res.banners) ? res.banners : [],
            categories: Array.isArray(res.categories) ? res.categories : [],
          });
        }
      } catch (err) {
        if (active && err?.code !== 'BACKEND_OFFLINE') {
          pushToast(formatErrorMessage(err), 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadShowcase();
    return () => {
      active = false;
    };
  }, [pushToast]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set('q', searchQ.trim());
    if (searchSubcategory) params.set('subcategory', searchSubcategory);
    if (searchBudget) params.set('budgetBracket', searchBudget);
    navigate(`/directory?${params.toString()}`);
  };

  const midBanner = showcase.banners.find((b) => b.slot === 'HOMEPAGE_MID');
  const budgetEntries = Object.entries(meta?.budgetBrackets || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-16">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-10">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-white">
              Technical Consultants Directory
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight text-balance">
              Direct access to fractional CTOs, software architects, and senior engineers
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-neutral-400 max-w-2xl leading-relaxed">
              Validate architecture decisions, choose the right technology stack, and resolve scaling bottlenecks without hiring full-time technology leadership.
            </p>
          </div>

          <form onSubmit={handleQuickSearch} className="mt-8 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Skill, stack, or consultant"
                  className="w-full pl-10 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-white"
                />
              </div>
              <select
                value={searchSubcategory}
                onChange={(e) => setSearchSubcategory(e.target.value)}
                aria-label="Category"
                className="sm:col-span-4 px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-white"
              >
                <option value="">All Categories</option>
                {showcase.categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <select
                value={searchBudget}
                onChange={(e) => setSearchBudget(e.target.value)}
                aria-label="Budget range"
                className="sm:col-span-3 px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-white"
              >
                <option value="">Any Budget</option>
                {budgetEntries.map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
              >
                Search Consultants
              </button>
              <Link
                to="/get-matched"
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5"
              >
                <span>Get Matched</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-950 min-h-[260px]">
          <img
            src="/src/assets/images/hero_consultancy_workspace_1796440336827.jpg"
            alt="Software architecture review session in modern engineering workspace"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </motion.section>

      {/* Row 1: New Consultants (Last 30 Days) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              New Consultants
            </h2>
            <p className="text-sm text-slate-600 dark:text-neutral-400">
              Up to 30 consultants registered in the last 30 days, listed newest first.
            </p>
          </div>
          <Link
            to="/directory?sort=newest"
            className="text-sm font-medium text-blue-700 dark:text-white hover:underline whitespace-nowrap"
          >
            View all new consultants
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-48 rounded-xl bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 animate-pulse" />
            ))}
          </div>
        ) : showcase.newConsultants.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-sm text-slate-600 dark:text-neutral-400">
            No consultants joined in the last 30 days.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcase.newConsultants.map((c) => (
              <ConsultantCard key={c.id} consultant={c} />
            ))}
          </div>
        )}
      </section>

      {/* Row 2: Featured Consultants ($50 add-on + Exclusive Partners) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Featured Consultants
            </h2>
            <p className="text-sm text-slate-600 dark:text-neutral-400">
              Includes all Exclusive Partners (26+ approved projects) and consultants using the $50/month featuring add-on.
            </p>
          </div>
          <Link
            to="/pricing"
            className="text-sm font-medium text-blue-700 dark:text-white hover:underline whitespace-nowrap"
          >
            See featuring eligibility
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-48 rounded-xl bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcase.featuredConsultants.map((c) => (
              <ConsultantCard key={c.id} consultant={c} />
            ))}
          </div>
        )}
      </section>

      {/* Banner Advertisement Space */}
      {midBanner && (
        <section className="bg-slate-900 dark:bg-neutral-950 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs text-slate-400 dark:text-neutral-400">Sponsored Platform Action</p>
            <h3 className="mt-1 font-display text-xl font-semibold">{midBanner.title}</h3>
            <p className="mt-1 text-sm text-slate-300 dark:text-neutral-300 max-w-2xl">{midBanner.subtitle}</p>
          </div>
          <Link
            to={midBanner.targetUrl}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
          >
            {midBanner.ctaLabel}
          </Link>
        </section>
      )}

      {/* Category Tree: Consultants -> 8 Subcategories -> 3+ Sub-subcategories */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Browse by Technical Discipline
          </h2>
          <p className="text-sm text-slate-600 dark:text-neutral-400">
            Main category: Consultants. Select a specialized practice area to filter verified specialists.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {showcase.categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5"
            >
              <Link
                to={`/directory?subcategory=${encodeURIComponent(cat.name)}`}
                className="font-display text-base font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-white"
              >
                {cat.name}
              </Link>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-neutral-400">
                {cat.subSubcategories.map((sub) => (
                  <li key={sub}>
                    <Link
                      to={`/directory?subcategory=${encodeURIComponent(cat.name)}&subSubcategory=${encodeURIComponent(sub)}`}
                      className="hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
                    >
                      <span>{sub}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
