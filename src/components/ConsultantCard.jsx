import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Star } from 'lucide-react';

function getInitials(name) {
  return String(name || 'TC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function ConsultantCard({ consultant }) {
  const [imgError, setImgError] = useState(false);
  const showPhoto = Boolean(consultant.avatarUrl) && !imgError;

  return (
    <Link
      to={`/consultants/${consultant.id}`}
      className="group block bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5 hover:border-slate-400 dark:hover:border-white transition-all duration-200 hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-4">
        {showPhoto ? (
          <img
            src={consultant.avatarUrl}
            alt={consultant.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-neutral-900"
          />
        ) : (
          <div className="w-14 h-14 rounded-lg shrink-0 bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 flex items-center justify-center font-display font-semibold text-sm text-slate-700 dark:text-white">
            {getInitials(consultant.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-blue-700 dark:text-neutral-300 truncate">
              {consultant.badge}
              {consultant.featuredAddon && consultant.tier !== 'EXCLUSIVE' ? ' · Featured' : ''}
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white shrink-0 transition-colors" />
          </div>

          <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white truncate">
            {consultant.name}
          </h3>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-neutral-400 line-clamp-2 leading-snug">
            {consultant.headline}
          </p>
        </div>
      </div>

      {/* Zero-pill unboxed metadata row */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-neutral-400">
        <span className="font-medium text-slate-800 dark:text-neutral-200">{consultant.subcategory}</span>
        <span aria-hidden="true">/</span>
        <span>{consultant.subSubcategory}</span>
        <span aria-hidden="true">·</span>
        <span>{consultant.location}</span>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-neutral-400">
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
            ${consultant.hourlyRateUsd}/hr
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{consultant.completedProjects} completed</span>
          {consultant.averageRating && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 dark:text-white dark:fill-white" />
                {consultant.averageRating}
              </span>
            </>
          )}
        </div>
        <span className="text-emerald-700 dark:text-neutral-200 font-medium whitespace-nowrap">
          {consultant.availability}
        </span>
      </div>
    </Link>
  );
}
