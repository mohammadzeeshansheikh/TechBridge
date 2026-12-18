import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const { pushToast } = useToast();
  const [submitted, setSubmitted] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await axiosClient.post('/contact', values);
      setSubmitted(res.inquiry);
      reset();
      pushToast('Inquiry submitted to TechBridge operations.', 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Contact Us
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
          Questions about consultant verification, Enterprise onboarding, or billing support? Send a direct inquiry to the directory admin team.
        </p>
      </div>

      {submitted && (
        <div className="p-4 rounded-xl border border-emerald-300 dark:border-white bg-emerald-50 dark:bg-neutral-950 text-sm text-emerald-800 dark:text-white">
          Inquiry logged (Reference <span className="font-mono">{submitted.id}</span>). Our support team reviews inquiries in the Admin Console.
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              {...register('name', { required: 'Full name is required' })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Work Email</label>
            <input
              type="email"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
              })}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.email.message}</p>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Subject</label>
          <input
            type="text"
            {...register('subject', { required: 'Subject is required', minLength: { value: 3, message: 'Min 3 characters' } })}
            placeholder="e.g. Enterprise client verification or billing question"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
          />
          {errors.subject && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.subject.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Message</label>
          <textarea
            rows={4}
            {...register('message', {
              required: 'Message is required',
              minLength: { value: 10, message: 'At least 10 characters required' },
            })}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
          />
          {errors.message && <p className="mt-1 text-xs text-red-600 dark:text-white">{errors.message.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
        >
          {isSubmitting ? 'Sending...' : 'Send Inquiry'}
        </button>
      </form>
    </div>
  );
}
