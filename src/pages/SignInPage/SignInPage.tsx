import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/ui';
import { PATHS } from '@/config/paths';
import { useAuth, useSignIn } from '@/features/auth';
import './SignInPage.scss';

/**
 * Continue as guest, with nothing to sign up for. "Admin sign in" switches to the admin's form:
 * pass the Turnstile check, email a magic link, then "Check your email".
 */
export const SignInPage = () => {
  const { status: authStatus } = useAuth();
  const signIn = useSignIn();

  if (authStatus === 'signed-in' || authStatus === 'guest') {
    return <Navigate to={PATHS.home} replace />;
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    signIn.submit();
  };

  return (
    <main className="sign-in-page">
      <div className="sign-in-page-card">
        <p className="sign-in-page-brand">
          <span className="sign-in-page-logo" aria-hidden="true" />
          Touchline
        </p>

        {signIn.view === 'guest' ? (
          <section aria-labelledby="sign-in-heading">
            <h1 id="sign-in-heading" className="sign-in-page-title">
              Welcome to Touchline
            </h1>
            <p className="sign-in-page-text">
              No account needed. What you follow, pin and rate is saved in this browser.
            </p>
            {signIn.guestError && (
              <p className="sign-in-page-error" role="alert">
                Couldn’t continue: {signIn.guestError}
              </p>
            )}
            <Button
              variant="primary"
              className="sign-in-page-submit"
              onClick={signIn.continueAsGuest}
            >
              Continue as guest
            </Button>
            <button type="button" className="sign-in-page-switch" onClick={signIn.showAdmin}>
              Admin sign in
            </button>
          </section>
        ) : signIn.status === 'sent' ? (
          <section aria-labelledby="sign-in-heading" role="status">
            <h1 id="sign-in-heading" className="sign-in-page-title">
              Check your email
            </h1>
            <p className="sign-in-page-text">
              We sent a sign-in link to <strong>{signIn.sentTo}</strong>. Open it on this device to
              continue.
            </p>
            <Button className="sign-in-page-back" onClick={signIn.reset}>
              Use a different email
            </Button>
          </section>
        ) : (
          <form aria-labelledby="sign-in-heading" onSubmit={onSubmit}>
            <h1 id="sign-in-heading" className="sign-in-page-title">
              Admin sign in
            </h1>
            <p className="sign-in-page-text">We’ll email you a link.</p>
            <label className="sign-in-page-label" htmlFor="sign-in-email">
              Email
            </label>
            <input
              id="sign-in-email"
              className="sign-in-page-input"
              type="email"
              autoComplete="email"
              required
              value={signIn.email}
              onChange={(event) => signIn.setEmail(event.target.value)}
            />
            {signIn.captcha && <div ref={signIn.captcha.ref} className="sign-in-page-captcha" />}
            {signIn.captcha?.failed && (
              <p className="sign-in-page-error" role="alert">
                Couldn’t load the human check. Reload the page to try again.
              </p>
            )}
            {signIn.status === 'error' && (
              <p className="sign-in-page-error" role="alert">
                Couldn’t send the link: {signIn.error}
              </p>
            )}
            <Button
              type="submit"
              variant="primary"
              className="sign-in-page-submit"
              disabled={!signIn.canSubmit}
            >
              {signIn.status === 'sending' ? 'Sending…' : 'Email me a link'}
            </Button>
            <button type="button" className="sign-in-page-switch" onClick={signIn.showGuest}>
              Continue as guest instead
            </button>
          </form>
        )}
        <p className="sign-in-page-privacy">
          <Link to={PATHS.privacy} className="sign-in-page-link">
            Privacy
          </Link>
        </p>
      </div>
    </main>
  );
};
