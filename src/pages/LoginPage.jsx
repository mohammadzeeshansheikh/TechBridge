import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login, loginAdmin, claimAdmin, demoLogin } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/dashboard';

  const [mode, setMode] = useState('USER');
  const [adminStatus, setAdminStatus] = useState({ configured: true, mode: 'ENV_PASSCODE' });
  const [samples, setSamples] = useState({ clients: [], consultants: [] });

  const {
    register: regUser,
    handleSubmit: handleUserSubmit,
    formState: { errors: userErrors, isSubmitting: userBusy },
  } = useForm({ defaultValues: { email: '', password: '' } });

  const {
    register: regAdmin,
    handleSubmit: handleAdminSubmit,
    formState: { errors: adminErrors, isSubmitting: adminBusy },
  } = useForm({ defaultValues: { password: '' } });

  useEffect(() => {
    let active = true;
    async function fetchLoginHelpers() {
      try {
        const [admRes, smpRes] = await Promise.all([
          axiosClient.get('/auth/admin/status'),
          axiosClient.get('/auth/sample-accounts'),
        ]);
        if (active) {
          setAdminStatus(admRes);
          setSamples(smpRes);
        }
      } catch {
        // ignore helper fetch error
      }
    }
    fetchLoginHelpers();
    return () => {
      active = false;
    };
  }, []);

  const onUserLogin = async (values) => {
    try {
      await login(values);
      pushToast('Signed in successfully.', 'success');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const onAdminSubmit = async (values) => {
    try {
      if (!adminStatus.configured) {
        await claimAdmin(values.password);
        pushToast('Admin password claimed and session started.', 'success');
      } else {
        await loginAdmin(values.password);
        pushToast('Signed in to Admin Console.', 'success');
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const handleSampleSignIn = async (userId) => {
    try {
      await demoLogin(userId);
      pushToast('Signed in with sample directory account.', 'success');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-6 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Sign In</h1>
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-neutral-900 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('USER')}
              className={`px-3 py-1 rounded-md ${mode === 'USER' ? 'bg-white dark:bg-black text-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              Client / Consultant
            </button>
            <button
              type="button"
              onClick={() => setMode('ADMIN')}
              className={`px-3 py-1 rounded-md ${mode === 'ADMIN' ? 'bg-white dark:bg-black text-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              Admin
            </button>
          </div>
        </div>

        {mode === 'USER' ? (
          <form onSubmit={handleUserSubmit(onUserLogin)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Email Address</label>
              <input
                type="email"
                {...regUser('email', { required: 'Email is required' })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {userErrors.email && <p className="mt-1 text-xs text-red-600 dark:text-white">{userErrors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                type="password"
                {...regUser('password', { required: 'Password is required' })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {userErrors.password && <p className="mt-1 text-xs text-red-600 dark:text-white">{userErrors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={userBusy}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              {userBusy ? 'Signing in...' : 'Sign In with Axios'}
            </button>

            <p className="text-xs text-slate-600 dark:text-neutral-400">
              New to TechBridge?{' '}
              <Link to="/register" className="font-semibold text-blue-700 dark:text-white hover:underline">
                Register an account
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={handleAdminSubmit(onAdminSubmit)} className="space-y-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 text-xs text-slate-600 dark:text-neutral-400">
              {!adminStatus.configured
                ? 'First-run setup: Set an admin password (minimum 8 characters) to claim Admin CRUD privileges.'
                : 'Enter the configured administrator password to access Admin CRUD & project approvals.'}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {!adminStatus.configured ? 'Choose Admin Password' : 'Admin Password'}
              </label>
              <input
                type="password"
                {...regAdmin('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Minimum 8 characters required' },
                })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {adminErrors.password && <p className="mt-1 text-xs text-red-600 dark:text-white">{adminErrors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={adminBusy}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              {adminBusy
                ? 'Verifying...'
                : !adminStatus.configured
                ? 'Claim Admin Access'
                : 'Sign In to Admin Console'}
            </button>
          </form>
        )}
      </div>

      {/* Sample Accounts Panel for Testing All 8 Tiers */}
      <div className="lg:col-span-6 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Sample Directory Accounts (4 Client Plans · 8 Consultants)
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-neutral-400">
            Select any fictional client or consultant account below to test tier permissions, chat gating, Razorpay (India) vs Stripe (Global), and Get Matched limits.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Sample Clients</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {samples.clients.map((cli) => (
              <button
                key={cli.id}
                type="button"
                onClick={() => handleSampleSignIn(cli.id)}
                className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-blue-600 dark:hover:border-white text-xs transition-colors"
              >
                <div className="font-semibold text-slate-900 dark:text-white">{cli.name}</div>
                <div className="text-slate-500 dark:text-neutral-400">
                  {cli.plan} · {cli.country}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Sample Consultants</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {samples.consultants.map((con) => (
              <button
                key={con.id}
                type="button"
                onClick={() => handleSampleSignIn(con.id)}
                className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:border-blue-600 dark:hover:border-white text-xs transition-colors"
              >
                <div className="font-semibold text-slate-900 dark:text-white">{con.name}</div>
                <div className="text-slate-500 dark:text-neutral-400">
                  {con.tier} · {con.country}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
