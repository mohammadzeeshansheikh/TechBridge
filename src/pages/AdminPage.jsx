import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Check, Plus, Trash2 } from 'lucide-react';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useToast } from '../context/ToastContext';

const TABS = [
  { id: 'consultants', label: 'Consultants CRUD' },
  { id: 'clients', label: 'Clients & Badges' },
  { id: 'approvals', label: 'Project Approvals' },
  { id: 'categories', label: 'Categories' },
  { id: 'banners', label: 'Banners & Emails' },
];

export default function AdminPage() {
  const { pushToast } = useToast();
  const [tab, setTab] = useState('consultants');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingConsultant, setEditingConsultant] = useState(null);

  const {
    register: registerCon,
    handleSubmit: handleConSubmit,
    reset: resetCon,
    formState: { errors: conErrors, isSubmitting: conSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      headline: '',
      subcategory: 'Java',
      subSubcategory: 'Spring Boot',
      country: 'India',
      city: 'Bengaluru',
      hourlyRateUsd: 95,
      completedProjects: 1,
      tier: 'VERIFIED',
      featuredAddon: false,
    },
  });

  const {
    register: registerCat,
    handleSubmit: handleCatSubmit,
    reset: resetCat,
    formState: { errors: catErrors },
  } = useForm({ defaultValues: { name: '', subSubsText: '' } });

  const {
    register: registerBanner,
    handleSubmit: handleBannerSubmit,
    reset: resetBanner,
    formState: { errors: bannerErrors },
  } = useForm({
    defaultValues: { slot: 'HOMEPAGE_MID', title: '', subtitle: '', ctaLabel: 'Explore', targetUrl: '/directory' },
  });

  const loadOverview = useCallback(async () => {
    try {
      const res = await axiosClient.get('/admin/overview');
      setOverview(res);
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let active = true;
    async function initOverview() {
      try {
        const res = await axiosClient.get('/admin/overview');
        if (active) setOverview(res);
      } catch (err) {
        if (active) pushToast(formatErrorMessage(err), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    initOverview();
    return () => {
      active = false;
    };
  }, [pushToast]);

  const onCreateOrUpdateConsultant = async (values) => {
    try {
      if (editingConsultant) {
        await axiosClient.put(`/admin/consultants/${editingConsultant.id}`, {
          ...values,
          hourlyRateUsd: Number(values.hourlyRateUsd),
          completedProjects: Number(values.completedProjects),
        });
        pushToast('Consultant updated.', 'success');
        setEditingConsultant(null);
      } else {
        await axiosClient.post('/admin/consultants', {
          ...values,
          hourlyRateUsd: Number(values.hourlyRateUsd),
          completedProjects: Number(values.completedProjects),
        });
        pushToast('Consultant created.', 'success');
      }
      resetCon({
        name: '',
        email: '',
        headline: '',
        subcategory: 'Java',
        subSubcategory: 'Spring Boot',
        country: 'India',
        city: 'Bengaluru',
        hourlyRateUsd: 95,
        completedProjects: 1,
        tier: 'VERIFIED',
        featuredAddon: false,
      });
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const startEditConsultant = (c) => {
    setEditingConsultant(c);
    resetCon({
      name: c.name,
      email: 'updated@consult.example.com',
      headline: c.headline,
      subcategory: c.subcategory,
      subSubcategory: c.subSubcategory,
      country: c.country,
      city: c.location.split(',')[0] || 'Remote',
      hourlyRateUsd: c.hourlyRateUsd,
      completedProjects: c.completedProjects,
      tier: c.tier,
      featuredAddon: c.featuredAddon,
    });
  };

  const deleteConsultant = async (id) => {
    try {
      await axiosClient.delete(`/admin/consultants/${id}`);
      pushToast('Consultant deleted.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const updateClientRecord = async (clientId, patch) => {
    try {
      await axiosClient.put(`/admin/users/${clientId}`, patch);
      pushToast('Client account updated.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const deleteUserRecord = async (userId) => {
    try {
      await axiosClient.delete(`/admin/users/${userId}`);
      pushToast('User removed.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const approveProject = async (projectId) => {
    try {
      await axiosClient.post(`/admin/projects/${projectId}/approve`);
      pushToast('Project approved (Step 3). Consultant project count incremented.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const deleteProject = async (projectId) => {
    try {
      await axiosClient.delete(`/admin/projects/${projectId}`);
      pushToast('Project deleted.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const onCreateCategory = async (values) => {
    try {
      await axiosClient.post('/admin/categories', {
        name: values.name,
        subSubcategories: values.subSubsText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      resetCat();
      pushToast('Category added.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const deleteCategory = async (id) => {
    try {
      await axiosClient.delete(`/admin/categories/${id}`);
      pushToast('Category deleted.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const onCreateBanner = async (values) => {
    try {
      await axiosClient.post('/admin/banners', values);
      resetBanner();
      pushToast('Banner created.', 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const toggleBanner = async (banner) => {
    try {
      await axiosClient.put(`/admin/banners/${banner.id}`, { active: !banner.active });
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const deleteBanner = async (id) => {
    try {
      await axiosClient.delete(`/admin/banners/${id}`);
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const runRenewals = async () => {
    try {
      const res = await axiosClient.post('/admin/renewals/run');
      pushToast(`Sent ${res.remindersSent} renewal reminder(s). Downgraded ${res.downgraded.length} expired plan(s).`, 'success');
      loadOverview();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  if (loading || !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-10 w-64 bg-slate-200 dark:bg-neutral-900 rounded animate-pulse" />
        <div className="h-64 bg-slate-100 dark:bg-neutral-950 rounded-xl animate-pulse" />
      </div>
    );
  }

  const clientUsers = overview.users.filter((u) => u.role === 'CLIENT');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-white">Admin Privilege Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Directory Administration & CRUD
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            Manage consultants, client verification badges, completed project approvals, categories, banners, and renewal runs.
          </p>
        </div>

        <button
          type="button"
          onClick={runRenewals}
          className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          Run 7d / 1d Renewals & Downgrades
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Consultants CRUD */}
      {tab === 'consultants' && (
        <div className="space-y-8">
          <form
            onSubmit={handleConSubmit(onCreateOrUpdateConsultant)}
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editingConsultant ? `Edit Consultant: ${editingConsultant.name}` : 'Create Consultant'}
              </h2>
              {editingConsultant && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingConsultant(null);
                    resetCon();
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  {...registerCon('name', { required: 'Name required' })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
                {conErrors.name && <p className="text-xs text-red-600 dark:text-white mt-0.5">{conErrors.name.message}</p>}
              </div>

              {!editingConsultant && (
                <div>
                  <label className="block text-xs font-medium mb-1">Email</label>
                  <input
                    type="email"
                    {...registerCon('email', { required: 'Email required' })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  />
                  {conErrors.email && <p className="text-xs text-red-600 dark:text-white mt-0.5">{conErrors.email.message}</p>}
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Headline</label>
                <input
                  type="text"
                  {...registerCon('headline', { required: 'Headline required' })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
                {conErrors.headline && <p className="text-xs text-red-600 dark:text-white mt-0.5">{conErrors.headline.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Subcategory</label>
                <select
                  {...registerCon('subcategory')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                >
                  {overview.categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Country</label>
                <input
                  type="text"
                  {...registerCon('country')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Hourly Rate (USD)</label>
                <input
                  type="number"
                  {...registerCon('hourlyRateUsd', { min: 5 })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Completed Projects (Admin Only)</label>
                <input
                  type="number"
                  {...registerCon('completedProjects', { min: 0 })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Tier</label>
                <select
                  {...registerCon('tier')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                >
                  <option value="STANDARD">Standard Member</option>
                  <option value="VERIFIED">Verified Consultant</option>
                  <option value="PREMIUM">Premium Consultant</option>
                  <option value="EXCLUSIVE">Exclusive Partner</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium pt-5">
                <input type="checkbox" {...registerCon('featuredAddon')} className="rounded" />
                <span>$50 Featured Add-on</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={conSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingConsultant ? 'Update Consultant' : 'Create Consultant'}</span>
            </button>
          </form>

          <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500 dark:text-neutral-400 border-b border-slate-200 dark:border-neutral-800">
                <tr>
                  <th className="py-2 pr-4">Consultant</th>
                  <th className="py-2 pr-4">Discipline</th>
                  <th className="py-2 pr-4">Tier</th>
                  <th className="py-2 pr-4">Projects</th>
                  <th className="py-2 pr-4">Rate</th>
                  <th className="py-2 pr-4">Featured</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {overview.consultants.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{c.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600 dark:text-neutral-400">
                      {c.subcategory} / {c.subSubcategory}
                    </td>
                    <td className="py-3 pr-4 text-xs">{c.tier}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums">{c.completedProjects}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums">${c.hourlyRateUsd}</td>
                    <td className="py-3 pr-4 text-xs">{c.isFeaturedInRow2 ? 'Yes' : 'No'}</td>
                    <td className="py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditConsultant(c)}
                        className="text-xs font-semibold text-blue-700 dark:text-white hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteConsultant(c.id)}
                        className="text-xs font-semibold text-red-600 dark:text-white hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Clients & Verification Badges */}
      {tab === 'clients' && (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500 dark:text-neutral-400 border-b border-slate-200 dark:border-neutral-800">
              <tr>
                <th className="py-2 pr-4">Client</th>
                <th className="py-2 pr-4">Company</th>
                <th className="py-2 pr-4">Country</th>
                <th className="py-2 pr-4">Plan</th>
                <th className="py-2 pr-4">Verified Badge</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
              {clientUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-neutral-400">{u.companyName}</td>
                  <td className="py-3 pr-4 text-xs">{u.country}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={u.clientPlan}
                      onChange={(e) => updateClientRecord(u.id, { clientPlan: e.target.value })}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                    >
                      <option value="CLIENT_FREE">Client Free</option>
                      <option value="CLIENT_VERIFIED">Client Verified</option>
                      <option value="CLIENT_BUSINESS">Client Business</option>
                      <option value="CLIENT_ENTERPRISE">Client Enterprise</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => updateClientRecord(u.id, { companyVerified: !u.companyVerified })}
                      className="text-xs font-semibold text-blue-700 dark:text-white hover:underline"
                    >
                      {u.companyVerified ? 'Verified (Toggle)' : 'Unverified (Verify)'}
                    </button>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteUserRecord(u.id)}
                      className="text-xs font-semibold text-red-600 dark:text-white hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Project Approvals (Step 3 of 3-Step Approval) */}
      {tab === 'approvals' && (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Project Completion Queue
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-neutral-800">
            {overview.projects.map((p) => (
              <div key={p.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-neutral-400">
                    {p.companyName} · Status: <strong className="text-slate-900 dark:text-white">{p.completionStatus}</strong>
                    {p.assignedConsultantName ? ` · Consultant: ${p.assignedConsultantName}` : ''}
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {p.completionStatus === 'CLIENT_CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => approveProject(p.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve Completion (Step 3)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteProject(p.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-white hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Categories CRUD */}
      {tab === 'categories' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCatSubmit(onCreateCategory)}
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Subcategory Name</label>
              <input
                type="text"
                {...registerCat('name', { required: 'Category name required' })}
                placeholder="e.g. Cybersecurity"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {catErrors.name && <p className="text-xs text-red-600 dark:text-white mt-0.5">{catErrors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">3+ Sub-subcategories (comma-separated)</label>
              <input
                type="text"
                {...registerCat('subSubsText', { required: 'At least 3 sub-subcategories required' })}
                placeholder="AppSec Audits, Cloud IAM, SOC2"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {catErrors.subSubsText && <p className="text-xs text-red-600 dark:text-white mt-0.5">{catErrors.subSubsText.message}</p>}
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200">
              Add Category
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {overview.categories.map((cat) => (
              <div key={cat.id} className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{cat.name}</h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-neutral-400">
                    {cat.subSubcategories.map((sub) => (
                      <li key={sub}>{sub}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat.id)}
                  className="mt-4 text-left text-xs font-semibold text-red-600 dark:text-white hover:underline"
                >
                  Delete Subcategory
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Banners, Email Logs & Contact Inquiries */}
      {tab === 'banners' && (
        <div className="space-y-8">
          <form
            onSubmit={handleBannerSubmit(onCreateBanner)}
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Slot</label>
              <select
                {...registerBanner('slot')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              >
                <option value="HOMEPAGE_MID">HOMEPAGE_MID</option>
                <option value="DIRECTORY_TOP">DIRECTORY_TOP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                {...registerBanner('title', { required: 'Title required' })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {bannerErrors.title && <p className="text-xs text-red-600 dark:text-white">{bannerErrors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subtitle</label>
              <input
                type="text"
                {...registerBanner('subtitle')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">CTA Label</label>
              <input
                type="text"
                {...registerBanner('ctaLabel', { required: 'Required' })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200">
              Create Banner
            </button>
          </form>

          <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Banner Advertisement Spaces</h2>
            {overview.banners.map((b) => (
              <div key={b.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-neutral-800 last:border-0 text-sm">
                <div>
                  <span className="font-mono text-xs text-slate-500 mr-2">[{b.slot}]</span>
                  <strong className="text-slate-900 dark:text-white">{b.title}</strong>
                  <span className="text-slate-500 ml-2">— {b.subtitle}</span>
                </div>
                <div className="space-x-3 text-xs shrink-0">
                  <button type="button" onClick={() => toggleBanner(b)} className="font-semibold text-blue-700 dark:text-white">
                    {b.active ? 'Active (Disable)' : 'Inactive (Enable)'}
                  </button>
                  <button type="button" onClick={() => deleteBanner(b.id)} className="font-semibold text-red-600 dark:text-white">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Renewal Reminder Email Logs ({overview.emailLogs.length})</h2>
              {overview.emailLogs.length === 0 ? (
                <p className="text-xs text-slate-500">Click &ldquo;Run 7d / 1d Renewals &amp; Downgrades&rdquo; above to preview generated emails.</p>
              ) : (
                overview.emailLogs.map((e) => (
                  <div key={e.id} className="p-3 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 text-xs space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-white">{e.subject}</div>
                    <div className="text-slate-500">To: {e.to} · Template: {e.template}</div>
                    <p className="text-slate-600 dark:text-neutral-400">{e.preview}</p>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Contact Us Inquiries ({overview.inquiries.length})</h2>
              {overview.inquiries.length === 0 ? (
                <p className="text-xs text-slate-500">No support inquiries submitted yet.</p>
              ) : (
                overview.inquiries.map((inq) => (
                  <div key={inq.id} className="p-3 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 text-xs space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-white">{inq.subject}</div>
                    <div className="text-slate-500">{inq.name} ({inq.email})</div>
                    <p className="text-slate-600 dark:text-neutral-400">{inq.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
