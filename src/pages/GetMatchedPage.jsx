import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConsultantCard from '../components/ConsultantCard';

export default function GetMatchedPage() {
  const { meta, isClient, user } = useAuth();
  const { pushToast } = useToast();
  const [result, setResult] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      projectTitle: '',
      subcategory: 'Java',
      subSubcategory: 'Spring Boot',
      skillsText: 'Spring Boot, MySQL, Microservices',
      budgetBracket: '100_200',
      language: 'English',
      location: 'India',
      availability: 'Available Now',
      summary: '',
    },
  });

  const categories = meta?.categories || [];
  const selectedSub = watch('subcategory');
  const subSubs = categories.find((c) => c.name === selectedSub)?.subSubcategories || [];
  const budgetEntries = Object.entries(meta?.budgetBrackets || {});

  const onSubmit = async (values) => {
    try {
      const payload = {
        projectTitle: values.projectTitle,
        subcategory: values.subcategory,
        subSubcategory: values.subSubcategory,
        skills: values.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        budgetBracket: values.budgetBracket,
        language: values.language,
        location: values.location,
        availability: values.availability,
        summary: values.summary,
      };
      const res = await axiosClient.post('/matching/run', payload);
      setResult(res);
      pushToast(`Matched and dispatched free leads to top ${res.topN} consultants.`, 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Get Matched
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400 max-w-2xl">
          Requests are routed to the top 3 consultants (top 5 for Client Enterprise), ranked by membership tier first and then by skill, budget, language, location, and availability. Get Matched leads are always free for consultants.
        </p>
      </div>

      {!isClient ? (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Client Sign-In Required
          </h2>
          <p className="text-sm text-slate-600 dark:text-neutral-400">
            Sign in with any Client account (Free, Verified, Business, or Enterprise) to run Get Matched and dispatch free leads.
          </p>
          <Link
            to="/login"
            className="inline-block px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            Sign In or Switch Sample Client
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400">
            <span>Signed in as {user.name} ({user.clientPlan})</span>
            <span>
              Routing limit: <strong className="text-slate-900 dark:text-white">{user.clientPlan === 'CLIENT_ENTERPRISE' ? 'Top 5 Consultants' : 'Top 3 Consultants'}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                Project or Advisory Title
              </label>
              <input
                type="text"
                {...register('projectTitle', {
                  required: 'Project title is required',
                  minLength: { value: 4, message: 'At least 4 characters required' },
                })}
                placeholder="e.g. Migrate Spring Boot monolith to sharded microservices"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.projectTitle && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.projectTitle.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">Subcategory</label>
              <select
                {...register('subcategory', { required: true })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">Sub-subcategory</label>
              <select
                {...register('subSubcategory')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                {subSubs.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                {...register('skillsText', { required: 'Specify at least one skill' })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.skillsText && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.skillsText.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                Hourly Budget Bracket (USD)
              </label>
              <select
                {...register('budgetBracket')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                {budgetEntries.map(([key, item]) => (
                  <option key={key} value={key}>{item.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">Preferred Language</label>
              <input
                type="text"
                {...register('language')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">Preferred Country / Location</label>
              <input
                type="text"
                {...register('location')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">Technical Summary</label>
              <textarea
                rows={3}
                {...register('summary')}
                placeholder="Outline current architecture constraints, timeline, or handover goals..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
          >
            {isSubmitting ? 'Matching Consultants...' : 'Find & Notify Ranked Consultants'}
          </button>
        </form>
      )}

      {result && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Ranked Matches (Top {result.topN} — Tier Priority First)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {result.matches.map((m, idx) => (
              <div key={m.consultant.id} className="space-y-2">
                <div className="text-xs font-medium text-slate-600 dark:text-neutral-400 flex items-center justify-between px-1">
                  <span>Rank #{idx + 1} · {m.consultant.tier}</span>
                  <span className="font-mono tabular-nums">Match {m.matchScore}%</span>
                </div>
                <ConsultantCard consultant={m.consultant} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
