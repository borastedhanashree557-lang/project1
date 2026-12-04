import React, { useState } from 'react';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  errorMessage: string | null;
  submitting: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  errorMessage,
  submitting,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    await onLogin(email.trim(), password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
      >
        <div className="px-gutter-lg py-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-sm">
          <span className="w-10 h-10 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              medical_services
            </span>
          </span>
          <div>
            <h1 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              MediCare · Tenant Admin
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to Sahyadri Care Clinic governance console
            </p>
          </div>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          {errorMessage && (
            <div
              role="alert"
              className="px-3 py-2 rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              Administrator Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rajendra.sawant@sahyadricare.in"
              className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => {
                setEmail('rajendra.sawant@sahyadricare.in');
                setPassword('SahyadriAdmin#2026');
              }}
              className="self-start font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Fill local dev admin credentials
            </button>
          )}
        </div>

        <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign in to console'}
          </button>
        </div>
      </form>
    </div>
  );
};
