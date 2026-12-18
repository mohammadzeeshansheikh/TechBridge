import { useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PricingPage() {
  const { meta, user, consultantProfile, isConsultant, isClient, refreshMe } = useAuth();
  const { pushToast } = useToast();
  const [cycle, setCycle] = useState('MONTHLY');
  const [busyKey, setBusyKey] = useState('');
  const [receipt, setReceipt] = useState(null);

  const consultantPlans = meta?.consultantPlans || {};
  const clientPlans = meta?.clientPlans || {};

  const handleCheckout = async (targetPlan, featuredAddon) => {
    setBusyKey(targetPlan || 'FEATURED');
    try {
      const res = await axiosClient.post('/payments/membership', {
        targetPlan,
        billingCycle: cycle,
        featuredAddon,
      });
      setReceipt(res.payment);
      await refreshMe();
      pushToast(`Plan updated via ${res.payment.gateway} (${res.payment.currency} ${res.payment.chargedAmount}).`, 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Membership Plans & Pricing
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400 max-w-2xl">
            Consultant tiers unlock only when you meet the admin-approved completed project threshold. India accounts bill in INR (Razorpay test mode); global accounts bill in USD (Stripe test mode).
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 self-start">
          <button
            type="button"
            onClick={() => setCycle('MONTHLY')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              cycle === 'MONTHLY'
                ? 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-neutral-400'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('YEARLY')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              cycle === 'YEARLY'
                ? 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-neutral-400'
            }`}
          >
            Yearly
          </button>
        </div>
      </div>

      {receipt && (
        <div className="p-4 rounded-xl border border-emerald-300 dark:border-white bg-emerald-50 dark:bg-neutral-950 text-sm text-emerald-800 dark:text-white">
          Checkout succeeded ({receipt.gateway} Test Mode): <span className="font-mono">{receipt.currency} {receipt.chargedAmount}</span> · Ref: <span className="font-mono">{receipt.paymentRef}</span>
        </div>
      )}

      {/* 4 Consultant Plans + $50 Add-on */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Consultant Plans (4 Tiers)
          </h2>
          {isConsultant && (
            <span className="text-xs text-slate-600 dark:text-neutral-400 tabular-nums">
              Your approved projects: <strong className="text-slate-900 dark:text-white">{consultantProfile?.completedProjects ?? 0}</strong> · Current tier: <strong className="text-slate-900 dark:text-white">{consultantProfile?.tier}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {Object.entries(consultantPlans).map(([key, plan]) => {
            const price = cycle === 'YEARLY' ? plan.yearlyUsd : plan.monthlyUsd;
            const eligible = !isConsultant || (consultantProfile?.completedProjects ?? 0) >= plan.minProjects;
            const isCurrent = isConsultant && consultantProfile?.tier === key;

            return (
              <div
                key={key}
                className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-blue-700 dark:text-white">
                    Eligibility: {plan.maxProjectsLabel}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {plan.label}
                  </h3>
                  <div className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                    ${price}
                    <span className="text-xs font-normal text-slate-500 dark:text-neutral-400">
                      /{cycle === 'YEARLY' ? 'yr' : 'mo'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-neutral-400 pt-2 border-t border-slate-100 dark:border-neutral-800">
                    <li>Lead fee: <strong className="text-slate-900 dark:text-white">{plan.leadFeeUsd === 0 ? '$0 (Unlimited)' : `$${plan.leadFeeUsd}/lead`}</strong></li>
                    <li>Get Matched leads: <strong className="text-slate-900 dark:text-white">Always Free</strong></li>
                    <li>Direct chat with paid clients: <strong className="text-slate-900 dark:text-white">{key === 'PREMIUM' || key === 'EXCLUSIVE' ? 'Enabled' : 'Not included'}</strong></li>
                    <li>Homepage Featured Row: <strong className="text-slate-900 dark:text-white">{key === 'EXCLUSIVE' ? 'Automatic' : 'Optional $50/mo'}</strong></li>
                  </ul>
                </div>

                {isConsultant ? (
                  <button
                    type="button"
                    disabled={!eligible || isCurrent || busyKey === key}
                    onClick={() => handleCheckout(key)}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 disabled:opacity-45 transition-colors"
                  >
                    {isCurrent ? 'Current Plan' : !eligible ? `Requires ${plan.minProjects}+ Projects` : busyKey === key ? 'Processing...' : `Select ${plan.label}`}
                  </button>
                ) : (
                  <Link
                    to="/register"
                    className="w-full text-center py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    Join as Consultant
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* $50 Featuring Add-on */}
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Featured Homepage Add-On — $50 / month
            </h3>
            <p className="text-sm text-slate-600 dark:text-neutral-400">
              Available to any consultant plan to appear in Row 2 &ldquo;Featured Consultants&rdquo; alongside Exclusive Partners.
            </p>
          </div>
          {isConsultant && (
            <button
              type="button"
              disabled={busyKey === 'FEATURED'}
              onClick={() => handleCheckout(undefined, !consultantProfile?.featuredAddon)}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 whitespace-nowrap shrink-0"
            >
              {consultantProfile?.featuredAddon ? 'Disable $50 Add-On' : 'Activate $50/mo Featuring'}
            </button>
          )}
        </div>
      </section>

      {/* 4 Client Plans */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Client Plans (4 Tiers)
          </h2>
          {isClient && (
            <span className="text-xs text-slate-600 dark:text-neutral-400">
              Current client plan: <strong className="text-slate-900 dark:text-white">{user?.clientPlan}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {Object.entries(clientPlans).map(([key, plan]) => {
            const price = cycle === 'YEARLY' ? plan.yearlyUsd : plan.monthlyUsd;
            const isCurrent = isClient && user?.clientPlan === key;

            return (
              <div
                key={key}
                className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-blue-700 dark:text-white">
                    Badge: {plan.badge}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {plan.label}
                  </h3>
                  <div className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                    ${price}
                    <span className="text-xs font-normal text-slate-500 dark:text-neutral-400">
                      /{cycle === 'YEARLY' ? 'yr' : 'mo'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-neutral-400 pt-2 border-t border-slate-100 dark:border-neutral-800">
                    <li>
                      Project posts:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {plan.maxActivePosts === null
                          ? 'Unlimited free posts'
                          : plan.postFeeUsd > 0
                          ? `1 active ($${plan.postFeeUsd}/30d)`
                          : `Up to ${plan.maxActivePosts} free posts`}
                      </strong>
                    </li>
                    <li>Direct chat: <strong className="text-slate-900 dark:text-white">{plan.directChat ? 'Unlocked (Premium/Exclusive)' : 'No direct chat'}</strong></li>
                    <li>Get Matched reach: <strong className="text-slate-900 dark:text-white">Top {plan.getMatchedTopN} consultants</strong></li>
                    <li>Featured project posts: <strong className="text-slate-900 dark:text-white">{plan.featuredPosts ? 'Pinned at top' : 'Standard order'}</strong></li>
                  </ul>
                </div>

                {isClient ? (
                  <button
                    type="button"
                    disabled={isCurrent || busyKey === key}
                    onClick={() => handleCheckout(key)}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 disabled:opacity-45 transition-colors"
                  >
                    {isCurrent ? 'Current Plan' : busyKey === key ? 'Processing...' : `Choose ${plan.label}`}
                  </button>
                ) : (
                  <Link
                    to="/register"
                    className="w-full text-center py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    Join as Client
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
