import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Calendar, ExternalLink, Lock, MessageSquare, Send, Star } from 'lucide-react';
import axiosClient, { formatErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ConsultantProfilePage() {
  const { id } = useParams();
  const { user, isClient, isAuthenticated } = useAuth();
  const { pushToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState(null);

  const {
    register: registerBooking,
    handleSubmit: handleBookingSubmit,
    watch: watchBooking,
    reset: resetBooking,
    formState: { errors: bookingErrors, isSubmitting: bookingSubmitting },
  } = useForm({
    defaultValues: {
      durationMinutes: '30',
      scheduledFor: '',
      topic: '',
    },
  });

  const {
    register: registerReview,
    handleSubmit: handleReviewSubmit,
    reset: resetReview,
    formState: { errors: reviewErrors, isSubmitting: reviewSubmitting },
  } = useForm({
    defaultValues: { rating: '5', comment: '' },
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/consultants/${id}`);
      setData(res);
      if (res.permissions?.canDirectChat) {
        const chatRes = await axiosClient.get(`/chat/${id}`);
        setChatMessages(chatRes.items || []);
      } else {
        setChatMessages([]);
      }
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, pushToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const onBookSession = async (values) => {
    try {
      const res = await axiosClient.post('/bookings', {
        consultantId: id,
        durationMinutes: Number(values.durationMinutes),
        scheduledFor: values.scheduledFor,
        topic: values.topic,
      });
      setLastPaymentReceipt(res.payment);
      resetBooking();
      pushToast(`Session booked via ${res.payment.gateway} (Test Mode).`, 'success');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  const onSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat) return;
    setSendingChat(true);
    try {
      const res = await axiosClient.post(`/chat/${id}`, { text: chatInput.trim() });
      setChatMessages((prev) => [...prev, res.message]);
      setChatInput('');
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    } finally {
      setSendingChat(false);
    }
  };

  const onSubmitReview = async (values) => {
    try {
      await axiosClient.post(`/consultants/${id}/reviews`, {
        rating: Number(values.rating),
        comment: values.comment,
      });
      resetReview();
      pushToast('Verified review published.', 'success');
      loadProfile();
    } catch (err) {
      pushToast(formatErrorMessage(err), 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-40 rounded-xl bg-slate-100 dark:bg-neutral-950 animate-pulse" />
        <div className="h-72 rounded-xl bg-slate-100 dark:bg-neutral-950 animate-pulse" />
      </div>
    );
  }

  if (!data?.consultant) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Consultant not found</h1>
        <Link to="/directory" className="mt-4 inline-block text-sm font-medium text-blue-700 dark:text-white">
          Back to Directory
        </Link>
      </div>
    );
  }

  const c = data.consultant;
  const reviews = data.reviews || [];
  const permissions = data.permissions || {};
  const isIndiaClient = (user?.country || '').toLowerCase() === 'india' || (user?.country || '').toLowerCase() === 'in';
  const durationVal = Number(watchBooking('durationMinutes'));
  const sessionPriceUsd = durationVal === 60 ? c.session60FeeUsd : c.session30FeeUsd;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header Summary Card */}
      <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            {c.avatarUrl ? (
              <img
                src={c.avatarUrl}
                alt={c.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-neutral-900"
              />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 flex items-center justify-center font-display text-xl font-bold text-slate-700 dark:text-neutral-200 shrink-0">
                {c.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-white">
                {c.badge} {c.featuredAddon && c.tier !== 'EXCLUSIVE' ? '· Featured' : ''}
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {c.name}
              </h1>
              <p className="mt-1 text-base text-slate-700 dark:text-neutral-300">{c.headline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-neutral-400">
                <span>{c.primaryCategory} / {c.subcategory} / {c.subSubcategory}</span>
                <span aria-hidden="true">·</span>
                <span>{c.location}</span>
                <span aria-hidden="true">·</span>
                <span>{c.timezone} ({c.workingHours})</span>
              </div>
            </div>
          </div>

          <div className="md:text-right shrink-0 space-y-1">
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              ${c.hourlyRateUsd}/hr
            </div>
            <div className="text-xs text-slate-500 dark:text-neutral-400">
              {c.budgetLabel} · {c.completedProjects} approved projects
            </div>
            <div className="text-xs font-medium text-emerald-700 dark:text-neutral-200">
              {c.availability}
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm text-slate-700 dark:text-neutral-300 leading-relaxed">{c.bio}</p>

        {/* Custom Fields Grid */}
        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs text-slate-500 dark:text-neutral-400">Technical Skills</div>
            <div className="mt-1 font-medium text-slate-900 dark:text-white">{c.skills.join(', ')}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-neutral-400">Programming Languages</div>
            <div className="mt-1 font-medium text-slate-900 dark:text-white">{c.programmingLanguages.join(', ')}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-neutral-400">Languages Spoken</div>
            <div className="mt-1 font-medium text-slate-900 dark:text-white">{c.languagesSpoken.join(', ')}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-neutral-400">Profiles</div>
            <div className="mt-1 flex items-center gap-3">
              {c.githubUrl ? (
                <a
                  href={c.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 dark:text-white hover:underline"
                >
                  GitHub <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-slate-400">No GitHub</span>
              )}
              {c.linkedinUrl ? (
                <a
                  href={c.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 dark:text-white hover:underline"
                >
                  LinkedIn <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-slate-400">No LinkedIn</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Portfolio & Reviews */}
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Past Work & Portfolio
            </h2>
            {c.portfolio.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-neutral-400">No portfolio case studies listed yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-neutral-800">
                {c.portfolio.map((pf) => (
                  <div key={pf.id} className="py-4 first:pt-0 last:pb-0">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{pf.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">{pf.summary}</p>
                    <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-neutral-200">
                      Outcome: {pf.outcome}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Verified Client Reviews ({reviews.length})
              </h2>
              {c.averageRating && (
                <span className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 dark:text-white dark:fill-white" />
                  {c.averageRating} / 5.0
                </span>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-neutral-400">
                No reviews yet. Clients can leave a review after a completed booking or admin-approved project.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-neutral-800">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-neutral-400">
                      <span className="font-semibold text-slate-800 dark:text-neutral-200">{rev.clientName}</span>
                      <span className="tabular-nums">{rev.rating}/5 · Verified via {rev.verifiedVia}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700 dark:text-neutral-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            {isClient && permissions.canReview && (
              <form onSubmit={handleReviewSubmit(onSubmitReview)} className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Leave a Verified Review</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    {...registerReview('rating', { required: 'Rating required' })}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  >
                    <option value="5">5 - Outstanding</option>
                    <option value="4">4 - Strong</option>
                    <option value="3">3 - Good</option>
                    <option value="2">2 - Fair</option>
                    <option value="1">1 - Poor</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  {...registerReview('comment', {
                    required: 'Comment is required',
                    minLength: { value: 10, message: 'At least 10 characters required' },
                  })}
                  placeholder="Share concrete outcomes from your completed session or project..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                />
                {reviewErrors.comment && <p className="text-xs text-red-600 dark:text-white">{reviewErrors.comment.message}</p>}
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                >
                  {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Right Column: Booking & Direct Chat */}
        <div className="lg:col-span-5 space-y-8">
          {/* Consultation Booking */}
          <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-700 dark:text-white" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Book Consultation Session
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 dark:border-neutral-800">
                <div className="text-slate-500 dark:text-neutral-400">30-Minute Session</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  ${c.session30FeeUsd}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-neutral-800">
                <div className="text-slate-500 dark:text-neutral-400">60-Minute Session</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  ${c.session60FeeUsd}
                </div>
              </div>
            </div>

            {!isClient ? (
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 text-xs text-slate-600 dark:text-neutral-400">
                {isAuthenticated ? 'Switch to a Client account to book consultations.' : 'Sign in as a Client account to book and pay in test mode.'}
                {!isAuthenticated && (
                  <Link to="/login" className="block mt-2 font-semibold text-blue-700 dark:text-white">
                    Sign In to Book
                  </Link>
                )}
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit(onBookSession)} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                    Session Length
                  </label>
                  <select
                    {...registerBooking('durationMinutes', { required: true })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  >
                    <option value="30">30 Minutes (${c.session30FeeUsd} USD)</option>
                    <option value="60">60 Minutes (${c.session60FeeUsd} USD)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                    Preferred Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    {...registerBooking('scheduledFor', { required: 'Select a date and time' })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  />
                  {bookingErrors.scheduledFor && (
                    <p className="mt-1 text-xs text-red-600 dark:text-white">{bookingErrors.scheduledFor.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-neutral-300 mb-1">
                    Agenda / Technical Topic
                  </label>
                  <input
                    type="text"
                    {...registerBooking('topic', {
                      required: 'Topic is required',
                      minLength: { value: 5, message: 'At least 5 characters' },
                    })}
                    placeholder="e.g. Microservice database partitioning review"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  />
                  {bookingErrors.topic && <p className="mt-1 text-xs text-red-600 dark:text-white">{bookingErrors.topic.message}</p>}
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 text-xs text-slate-600 dark:text-neutral-400">
                  Test-mode checkout gateway:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {isIndiaClient
                      ? `Razorpay (INR ₹${(sessionPriceUsd * 84).toLocaleString()})`
                      : `Stripe (USD $${sessionPriceUsd})`}
                  </strong>
                </div>

                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
                >
                  {bookingSubmitting ? 'Processing Test Payment...' : 'Pay & Confirm Booking'}
                </button>
              </form>
            )}

            {lastPaymentReceipt && (
              <div className="p-3 rounded-lg border border-emerald-300 dark:border-white bg-emerald-50 dark:bg-neutral-950 text-xs text-emerald-800 dark:text-white space-y-0.5">
                <div className="font-semibold">Booking Confirmed (Test Mode)</div>
                <div className="font-mono">
                  {lastPaymentReceipt.gateway} · {lastPaymentReceipt.currency} {lastPaymentReceipt.chargedAmount} · {lastPaymentReceipt.paymentRef}
                </div>
              </div>
            )}
          </section>

          {/* Direct Chat (Conditional Rule) */}
          <section className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-700 dark:text-white" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Direct Chat
              </h2>
            </div>

            {!permissions.canDirectChat ? (
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 space-y-2 text-xs text-slate-600 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-neutral-200">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Direct Chat Locked</span>
                </div>
                <p>{permissions.chatBlockReason}</p>
                <Link to="/pricing" className="inline-block font-semibold text-blue-700 dark:text-white hover:underline">
                  View Chat Eligibility & Plans
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-slate-500">No messages yet. Start the thread below.</p>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-lg text-xs ${
                          msg.senderRole === 'CLIENT'
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 ml-6'
                            : 'bg-slate-100 dark:bg-neutral-900 text-slate-800 dark:text-neutral-200 mr-6'
                        }`}
                      >
                        <div className="font-semibold opacity-80">{msg.senderName}</div>
                        <p className="mt-1 leading-relaxed">{msg.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={onSendChat} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Write a direct message..."
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-black"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat || !chatInput.trim()}
                    aria-label="Send direct message"
                    className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-white disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
