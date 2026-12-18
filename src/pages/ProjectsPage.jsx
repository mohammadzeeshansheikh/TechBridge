import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProjectsPage() {
  const { meta, user, isClient, isConsultant } = useAuth();
  const { pushToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      subcategory: 'Java',
      subSubcategory: 'Spring Boot',
      skillsText: 'Spring Boot, MySQL',
      budgetBracket: '100_200',
    },
  });

  const categories = meta?.categories || [];
  const selectedSub = watch('subcategory');
  const subSubs = categories.find((c) => c.name === selectedSub)?.subSubcategories || [];
  const budgetEntries = Object.entries(meta?.budgetBrackets || {});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const prjRes = await axiosClient.get('/projects');
      setProjects(prjRes.items || []);
      if (isConsultant || isClient) {
        const leadRes = await axiosClient.get('/leads');
        setLeads(leadRes.items || []);
      } else {
        setLeads([]);
      }
    } catch (err) {
      if (err?.code !== 'BACKEND_OFFLINE') {
        pushToast(formatErrorMessage(err), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [isClient, isConsultant, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onCreateProject = async (values) => {
    try {
      const res = await axiosClient.post('/projects', {
        title: values.title,
        description: values.description,
        subcategory: values.subcategory,
        subSubcategory: values.subSubcategory,
        requiredSkills: values.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        budgetBracket: values.budgetBracket,
      });
      reset();
      setShowForm(false);
      if (res.payment) {
        pushToast(`Project posted (${res.payment.gateway} test charge: ${res.payment.currency} ${res.payment.chargedAmount}).`, 'success');
      } else {
        pushToast('Project post published.', 'success');
      }
      loadData();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleClaimProject = async (projectId) => {
    try {
      await axiosClient.post(`/projects/${projectId}/claim`);
      pushToast('Project claimed. Track completion in your Dashboard.', 'success');
      loadData();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleUnlockLead = async (leadId) => {
    try {
      const res = await axiosClient.post(`/leads/${leadId}/unlock`);
      pushToast(
        res.payment.amountUsd === 0
          ? 'Free lead unlocked.'
          : `Lead unlocked via ${res.payment.gateway} (${res.payment.currency} ${res.payment.chargedAmount}).`,
        'success'
      );
      loadData();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const clientPlanMeta = user?.clientPlan ? meta?.clientPlans?.[user.clientPlan] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Client Project Board & Leads
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            Client Business and Enterprise project posts appear as Featured at the top. Client Free posts cost $10 for 30 days (1 active post at a time).
          </p>
        </div>

        {isClient && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {showForm ? 'Cancel Post' : 'Post a Project'}
          </button>
        )}
      </div>

      {showForm && isClient && (
        <form
          onSubmit={handleSubmit(onCreateProject)}
          className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-neutral-400">
            <span>Plan: <strong className="text-slate-900 dark:text-white">{clientPlanMeta?.label}</strong></span>
            <span>
              Post fee:{' '}
              <strong className="text-slate-900 dark:text-white">
                {clientPlanMeta?.postFeeUsd > 0 ? `$${clientPlanMeta.postFeeUsd} USD (30 days)` : 'Included Free'}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Project Title</label>
              <input
                type="text"
                {...register('title', {
                  required: 'Title is required',
                  minLength: { value: 6, message: 'Minimum 6 characters' },
                })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.title && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.title.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Subcategory</label>
              <select
                {...register('subcategory')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Specialization</label>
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
              <label className="block text-xs font-medium mb-1">Required Skills</label>
              <input
                type="text"
                {...register('skillsText')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Hourly Budget Bracket</label>
              <select
                {...register('budgetBracket')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                {budgetEntries.map(([key, item]) => (
                  <option key={key} value={key}>{item.label}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Scope & Technical Context</label>
              <textarea
                rows={3}
                {...register('description', {
                  required: 'Description is required',
                  minLength: { value: 15, message: 'At least 15 characters required' },
                })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.description && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.description.message}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            {isSubmitting ? 'Submitting...' : 'Publish Project Post'}
          </button>
        </form>
      )}

      {/* Consultant Lead Inbox */}
      {isConsultant && (
        <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Your Consultant Leads ({leads.length})
          </h2>
          {leads.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-neutral-400">No leads assigned yet.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-neutral-800">
              {leads.map((l) => (
                <div key={l.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-neutral-400">
                      {l.source.replace('_', ' ')} · Match {l.matchScore}% · Status: {l.status}
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{l.projectTitle}</h3>
                    <p className="text-sm text-slate-600 dark:text-neutral-400">
                      {l.unlocked ? `Client: ${l.clientName} — ${l.summary}` : 'Unlock lead to reveal client details.'}
                    </p>
                  </div>
                  {!l.unlocked ? (
                    <button
                      type="button"
                      onClick={() => handleUnlockLead(l.id)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0"
                    >
                      Unlock Lead ({l.leadFeeUsd === 0 ? 'Free' : `$${l.leadFeeUsd}`})
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-emerald-700 dark:text-neutral-200 whitespace-nowrap">
                      Unlocked ({l.leadFeeUsd === 0 ? 'Free' : `$${l.leadFeeUsd}`})
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Public Project Postings */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Active Client Projects
        </h2>

        {loading ? (
          <div className="h-40 rounded-xl bg-slate-100 dark:bg-neutral-950 animate-pulse" />
        ) : (
          <div className="space-y-4">
            {projects.map((p) => (
              <article
                key={p.id}
                className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-5"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-neutral-400">
                    {p.isFeatured && (
                      <span className="font-semibold text-blue-700 dark:text-white">Featured Post</span>
                    )}
                    {p.isFeatured && <span aria-hidden="true">·</span>}
                    <span className="font-medium text-slate-900 dark:text-white">{p.companyName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.subcategory} / {p.subSubcategory || 'General'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{meta?.budgetBrackets?.[p.budgetBracket]?.label || p.budgetBracket}</span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {p.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">{p.description}</p>
                  <div className="text-xs text-slate-500 dark:text-neutral-400">
                    Required: {p.requiredSkills.join(', ')} · Completion Status: <strong className="text-slate-800 dark:text-neutral-200">{p.completionStatus}</strong>
                    {p.assignedConsultantName ? ` · Assigned: ${p.assignedConsultantName}` : ''}
                  </div>
                </div>

                {isConsultant && p.completionStatus === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => handleClaimProject(p.id)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0 self-start"
                  >
                    Accept Engagement
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
