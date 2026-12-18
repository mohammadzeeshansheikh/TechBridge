import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register: registerAccount, meta } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: 'CLIENT',
      name: '',
      email: '',
      password: '',
      country: 'India',
      city: '',
      companyName: '',
      subcategory: 'Java',
      subSubcategory: 'Spring Boot',
      hourlyRateUsd: 65,
    },
  });

  const role = watch('role');
  const selectedSub = watch('subcategory');
  const categories = meta?.categories || [];
  const subSubs = categories.find((c) => c.name === selectedSub)?.subSubcategories || [];

  const onSubmit = async (values) => {
    try {
      await registerAccount({
        ...values,
        hourlyRateUsd: Number(values.hourlyRateUsd),
      });
      pushToast('Account created successfully.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Create Account</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
            Register as a Client Free or Consultant Standard Member. Country determines test-mode Razorpay (INR) or Stripe (USD).
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-neutral-700 cursor-pointer text-sm">
              <input type="radio" value="CLIENT" {...register('role')} />
              <span>Client / Business</span>
            </label>
            <label className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-neutral-700 cursor-pointer text-sm">
              <input type="radio" value="CONSULTANT" {...register('role')} />
              <span>Technical Consultant</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                type="text"
                {...register('name', { required: 'Full name is required', minLength: { value: 2, message: 'Min 2 chars' } })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input
                type="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Valid email required' },
                })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                type="password"
                {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 chars' } })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.password && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Country</label>
              <input
                type="text"
                {...register('country', { required: 'Country is required' })}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
              {errors.country && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.country.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">City</label>
              <input
                type="text"
                {...register('city')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
              />
            </div>

            {role === 'CLIENT' ? (
              <div>
                <label className="block text-xs font-medium mb-1">Company Name</label>
                <input
                  type="text"
                  {...register('companyName')}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium mb-1">Hourly Rate (USD)</label>
                  <input
                    type="number"
                    {...register('hourlyRateUsd', { min: 5 })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Primary Subcategory</label>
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
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            {isSubmitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <p className="text-xs text-slate-600 dark:text-neutral-400">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-blue-700 dark:text-white hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
