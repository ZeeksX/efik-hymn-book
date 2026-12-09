import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input, Button } from '../components/ui';

export const LoginPage: React.FC = () => {
  const { loginAdmin, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Please enter your admin email and password.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      await loginAdmin(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not sign in. Make sure the backend server is running.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-10">
      <Link
        to="/hymns"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground mb-6 transition-colors focus-ring rounded-md"
      >
        <ArrowLeft size={15} aria-hidden />
        <span>Back to Hymns</span>
      </Link>

      <div className="bg-surface border border-border rounded-2xl shadow-xs p-6 sm:p-8">
        <div className="text-center mb-6">
          <span className="inline-flex w-12 h-12 rounded-xl bg-primary-soft text-primary items-center justify-center mx-auto mb-3">
            <ShieldCheck size={24} aria-hidden />
          </span>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in as an administrator to edit hymns and review submitted corrections.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-danger-soft border border-danger/25 text-danger text-xs font-medium"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Admin email"
            type="email"
            autoComplete="email"
            placeholder="admin@efik.local"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrorMessage('');
            }}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrorMessage('');
            }}
          />

          <Button
            type="submit"
            loading={submitting}
            className="w-full min-h-11 bg-gold text-on-gold hover:bg-gold-strong"
          >
            Sign In as Admin
          </Button>
        </form>

        <p className="mt-5 pt-4 border-t border-border text-center text-xs text-muted-foreground leading-relaxed">
          Worshippers do not need an account to read hymns, save favourites, or submit corrections.
        </p>
      </div>
    </div>
  );
};
