import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import AuthLayout from "../components/AuthLayout";
import { ArrowRightIcon, LoaderIcon } from "lucide-react";
import { Link } from "react-router";

function LoginPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const { login, isLoggingIn } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    login(formData);
  };

  return (
    <AuthLayout
      eyebrow="Sign in"
      title={
        <>
          Pick up where
          <br />
          you left off.
        </>
      }
      lede="Your conversations are waiting. Messages are encrypted before they reach the database, then kept between you and the person you wrote to."
      panel={
        <>
          <p className="font-display text-[clamp(1.55rem,2.6vw,2.05rem)] leading-[1.25] tracking-[-0.01em] text-ink">
            &ldquo;A conversation is a thing you keep.&rdquo;
          </p>
          <div className="mt-8 h-px w-16 bg-clay" />
          <dl className="mt-8 space-y-0">
            <div className="flex gap-4 border-t border-rule/70 py-4">
              <dt className="w-6 shrink-0 font-mono text-[11px] uppercase tracking-label text-clay">
                01
              </dt>
              <dd className="text-[13.5px] leading-relaxed text-ink-soft">
                Messages are encrypted with AES-256-CBC before storage.
              </dd>
            </div>
            <div className="flex gap-4 border-t border-rule/70 py-4">
              <dt className="w-6 shrink-0 font-mono text-[11px] uppercase tracking-label text-clay">
                02
              </dt>
              <dd className="text-[13.5px] leading-relaxed text-ink-soft">
                Sessions travel in httpOnly cookies, never in local storage.
              </dd>
            </div>
            <div className="flex gap-4 border-t border-rule/70 py-4">
              <dt className="w-6 shrink-0 font-mono text-[11px] uppercase tracking-label text-clay">
                03
              </dt>
              <dd className="text-[13.5px] leading-relaxed text-ink-soft">
                One conversation at a time, with the person you chose.
              </dd>
            </div>
          </dl>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="field"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="field"
            placeholder="Your password"
          />
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          disabled={isLoggingIn}
          aria-busy={isLoggingIn}
        >
          {isLoggingIn ? (
            <>
              <LoaderIcon className="spinner h-4 w-4" aria-hidden="true" />
              Signing in
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5 text-[13.5px] text-ink-soft">
        <span>No account yet?</span>
        <Link
          to="/signup"
          className="inline-flex min-h-11 items-center gap-2 border-b border-ink pb-1 font-mono text-[11px] uppercase tracking-label text-ink transition-colors duration-150 hover:border-clay hover:text-clay"
        >
          Create one
          <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
