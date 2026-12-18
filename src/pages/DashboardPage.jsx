import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const { user, consultantProfile, meta, isConsultant, isClient, refreshMe } = useAuth();
  const { pushToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const loadWorkspace = useCallback(async () => {
    try {
      const [prjRes, bkgRes, leadRes] = await Promise.all([
        axiosClient.get('/projects'),
        axiosClient.get('/bookings'),
        axiosClient.get('/leads'),
      ]);
      setProjects(prjRes.items || []);
      setBookings(bkgRes.items || []);
      setLeads(leadRes.items || []);
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let active = true;
    async function initWorkspace() {
      try {
        const [prjRes, bkgRes, leadRes] = await Promise.all([
          axiosClient.get('/projects'),
          axiosClient.get('/bookings'),
          axiosClient.get('/leads'),
        ]);
        if (active) {
          setProjects(prjRes.items || []);
          setBookings(bkgRes.items || []);
          setLeads(leadRes.items || []);
        }
      } catch (err) {
        if (active) pushToast(formatErrorMessage(err), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    initWorkspace();
    return () => {
      active = false;
    };
  }, [pushToast]);

  useEffect(() => {
    if (consultantProfile) {
      reset({
        headline: consultantProfile.headline || '',
        bio: consultantProfile.bio || '',
        hourlyRateUsd: consultantProfile.hourlyRateUsd || 60,
        session30FeeUsd: consultantProfile.session30FeeUsd || 35,
        session60FeeUsd: consultantProfile.session60FeeUsd || 60,
        workingHours: consultantProfile.workingHours || '09:00–18:00',
        timezone: consultantProfile.timezone || 'UTC',
        availability: consultantProfile.availability || 'Available Now',
        githubUrl: consultantProfile.githubUrl || '',
        linkedinUrl: consultantProfile.linkedinUrl || '',
        skillsText: (consultantProfile.skills || []).join(', '),
        languagesText: (consultantProfile.languagesSpoken || []).join(', '),
      });
    }
  }, [consultantProfile, reset]);

  const onSaveConsultantProfile = async (values) => {
    try {
      await axiosClient.put('/consultant/profile', {
        headline: values.headline,
        bio: values.bio,
        hourlyRateUsd: Number(values.hourlyRateUsd),
        session30FeeUsd: Number(values.session30FeeUsd),
        session60FeeUsd: Number(values.session60FeeUsd),
        workingHours: values.workingHours,
        timezone: values.timezone,
        availability: values.availability,
        githubUrl: values.githubUrl,
        linkedinUrl: values.linkedinUrl,
        skills: values.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        languagesSpoken: values.languagesText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      await refreshMe();
      pushToast('Consultant profile updated.', 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleConsultantMarkDone = async (projectId) => {
    try {
      await axiosClient.post(`/projects/${projectId}/consultant-done`);
      pushToast('Marked done (Step 1 of 3). Awaiting client confirmation.', 'success');
      loadWorkspace();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleClientConfirmDone = async (projectId) => {
    try {
      await axiosClient.post(`/projects/${projectId}/client-confirm`);
      pushToast('Confirmed completion (Step 2 of 3). Queued for admin approval.', 'success');
      loadWorkspace();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    try {
      await axiosClient.post(`/bookings/${bookingId}/complete`);
      pushToast('Consultation marked completed. Client can now submit a review.', 'success');
      loadWorkspace();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const relevantProjects = projects.filter((p) =>
    isConsultant ? p.assignedConsultantId === consultantProfile?.id : p.clientId === user?.id
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-white">
            {isConsultant ? `Consultant Workspace · ${consultantProfile?.badge}` : `Client Workspace · ${meta?.clientPlans?.[user?.clientPlan]?.label || user?.clientPlan}`}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            {user?.city}, {user?.country} · {user?.email}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/pricing"
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200"
          >
            Manage Plan
          </Link>
          {isConsultant && consultantProfile && (
            <Link
              to={`/consultants/${consultantProfile.id}`}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              View Public Profile
            </Link>
          )}
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-neutral-400">
            {isConsultant ? 'Admin-Approved Projects' : 'Active / Past Projects'}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {isConsultant ? consultantProfile?.completedProjects ?? 0 : relevantProjects.length}
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-neutral-400">Consultations Booked</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {bookings.length}
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-neutral-400">
            {isConsultant ? 'Matched / Project Leads' : 'Dispatched Leads'}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {leads.length}
          </div>
        </div>
      </div>

      {/* 3-Step Project Completion Workflow */}
      <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            3-Step Project Completion Workflow
          </h2>
          <p className="text-xs text-slate-600 dark:text-neutral-400">
            Completed project counts update only when Consultant marks done, Client confirms, and Admin approves.
          </p>
        </div>

        {loading ? (
          <div className="h-24 bg-slate-100 dark:bg-neutral-900 rounded animate-pulse" />
        ) : relevantProjects.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-neutral-400">
            No assigned projects in progress. Visit the <Link to="/projects" className="text-blue-700 dark:text-white underline">Projects board</Link>.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-neutral-800">
            {relevantProjects.map((p) => (
              <div key={p.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Status: <strong className="text-slate-800 dark:text-neutral-200">{p.completionStatus}</strong>
                    {p.assignedConsultantName ? ` · Consultant: ${p.assignedConsultantName}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isConsultant && p.completionStatus === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => handleConsultantMarkDone(p.id)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                    >
                      Mark Project Done (Step 1)
                    </button>
                  )}
                  {isClient && p.completionStatus === 'CONSULTANT_DONE' && (
                    <button
                      type="button"
                      onClick={() => handleClientConfirmDone(p.id)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                    >
                      Confirm Completion (Step 2)
                    </button>
                  )}
                  {p.completionStatus === 'CLIENT_CONFIRMED' && (
                    <span className="text-xs font-medium text-amber-700 dark:text-neutral-300">
                      Awaiting Admin Approval (Step 3)
                    </span>
                  )}
                  {p.completionStatus === 'ADMIN_APPROVED' && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-neutral-200">
                      Admin Approved
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bookings List */}
      <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Consultation Bookings
        </h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-neutral-400">No consultation bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500 dark:text-neutral-400 border-b border-slate-200 dark:border-neutral-800">
                <tr>
                  <th className="py-2 pr-4">Topic</th>
                  <th className="py-2 pr-4">{isConsultant ? 'Client' : 'Consultant'}</th>
                  <th className="py-2 pr-4">Length</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{b.topic}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-neutral-400">
                      {isConsultant ? b.clientName : b.consultantName}
                    </td>
                    <td className="py-3 pr-4 tabular-nums">{b.durationMinutes} min</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-xs">
                      {b.gateway} · {b.currency} {b.chargedAmount}
                    </td>
                    <td className="py-3 pr-4 text-xs">{b.status}</td>
                    <td className="py-3 text-right">
                      {b.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => handleCompleteBooking(b.id)}
                          className="text-xs font-semibold text-blue-700 dark:text-white hover:underline"
                        >
                          Mark Completed
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Consultant Profile Editor */}
      {isConsultant && (
        <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Edit Consultant Profile & Session Fees
          </h2>
          <form onSubmit={handleSubmit(onSaveConsultantProfile)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Headline</label>
              <input
                type="text"
                {...register('headline', { required: 'Required', minLength: { value: 8, message: 'Min 8 characters' } })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.headline && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.headline.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Bio</label>
              <textarea
                rows={3}
                {...register('bio')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Hourly Rate (USD)</label>
              <input
                type="number"
                {...register('hourlyRateUsd', { required: true, min: { value: 5, message: 'Min $5' } })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.hourlyRateUsd && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.hourlyRateUsd.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Availability</label>
              <select
                {...register('availability')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                <option value="Available Now">Available Now</option>
                <option value="This Week">This Week</option>
                <option value="Next Month">Next Month</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">30-Minute Session Fee (USD)</label>
              <input
                type="number"
                {...register('session30FeeUsd', { required: true, min: 5 })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">60-Minute Session Fee (USD)</label>
              <input
                type="number"
                {...register('session60FeeUsd', { required: true, min: 10 })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Working Hours</label>
              <input
                type="text"
                {...register('workingHours')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Timezone</label>
              <input
                type="text"
                {...register('timezone')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Technical Skills (comma-separated)</label>
              <input
                type="text"
                {...register('skillsText')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Languages Spoken (comma-separated)</label>
              <input
                type="text"
                {...register('languagesText')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">GitHub URL</label>
              <input
                type="url"
                {...register('githubUrl')}
                placeholder="https://github.com/..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">LinkedIn URL</label>
              <input
                type="url"
                {...register('linkedinUrl')}
                placeholder="https://linkedin.com/in/..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                {isSubmitting ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
