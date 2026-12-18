import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function Footer() {
  const { isDark } = useTheme();
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-black mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-2">
          <Link to="/" className="inline-flex items-center gap-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            {!logoError && (
              <img
                src={isDark ? '/assets/aistudio/bridge-logo-white_e58f50c6.png' : '/assets/aistudio/bridge-logo-black_c662df35.png'}
                alt="TechBridge logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-10 w-auto object-contain shrink-0"
              />
            )}
            <span>TechBridge</span>
          </Link>
          <p className="mt-2 text-slate-600 dark:text-neutral-400 max-w-md leading-relaxed">
            A structured technical consultants directory connecting businesses with fractional CTOs, software architects, and senior developers for architecture reviews and delivery.
          </p>
          <p className="mt-4 text-xs text-slate-500 dark:text-neutral-500">
            Test-mode payments via Razorpay (India / INR) and Stripe (Global / USD).
          </p>
        </div>

        <div>
          <h3 className="font-display font-semibold text-slate-900 dark:text-white mb-3">Directory</h3>
          <ul className="space-y-2 text-slate-600 dark:text-neutral-400">
            <li><Link to="/directory" className="hover:text-slate-900 dark:hover:text-white">Browse Consultants</Link></li>
            <li><Link to="/get-matched" className="hover:text-slate-900 dark:hover:text-white">Get Matched</Link></li>
            <li><Link to="/projects" className="hover:text-slate-900 dark:hover:text-white">Client Projects</Link></li>
            <li><Link to="/pricing" className="hover:text-slate-900 dark:hover:text-white">Membership Plans</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-slate-900 dark:text-white mb-3">Account & Support</h3>
          <ul className="space-y-2 text-slate-600 dark:text-neutral-400">
            <li><Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Sign In</Link></li>
            <li><Link to="/register" className="hover:text-slate-900 dark:hover:text-white">Create Account</Link></li>
            <li><Link to="/contact" className="hover:text-slate-900 dark:hover:text-white">Contact Us</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-neutral-400">
          <span>TechBridge Technical Consultants Directory</span>
          <span>BusinessLabs Project Architecture</span>
        </div>
      </div>
    </footer>
  );
}
