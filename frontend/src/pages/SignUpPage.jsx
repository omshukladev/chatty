import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import AuthLayout from "../components/AuthLayout";
import { ArrowRightIcon, LoaderIcon } from "lucide-react";
import { Link } from "react-router";

function SignUpPage() {
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "" });
  const { signup, isSigningUp } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    signup(formData);
  };

  return (
    <AuthLayout
      eyebrow="Create account"
      title={
        <>
          Begin a
          <br />
          correspondence.
        </>
      }
      lede="A name, an email, a password. That is the whole setup. Your first message can go out as soon as the account exists."
      panel={
        <>
          <p className="font-display text-[clamp(1.55rem,2.6vw,2.05rem)] leading-[1.25] tracking-[-0.01em] text-ink">
            Two people, one thread.
          </p>
          <div className="mt-8 border-y border-rule/70 py-5">
            <p className="font-display text-[15px] italic leading-[1.8] text-ink-soft">
              I will write on Tuesday, once the workshop closes. Bring the
              sketches from the east wall if you still have them.
            </p>
            <div className="mt-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-label text-ink-muted">
              <span>Specimen</span>
              <span>14:20</span>
            </div>
          </div>
          <dl className="mt-8 space-y-0">
            <div className="flex gap-4 border-t border-rule/70 py-4">
              <dt className="w-6 shrink-0 font-mono text-[11px] uppercase tracking-label text-clay">
                01
              </dt>
              <dd className="text-[13.5px] leading-relaxed text-ink-soft">
                Passwords are hashed with bcrypt, never stored as text.
              </dd>
            </div>
            <div className="flex gap-4 border-t border-rule/70 py-4">
              <dt className="w-6 shrink-0 font-mono text-[11px] uppercase tracking-label text-clay">
                02
              </dt>
              <dd className="text-[13.5px] leading-relaxed text-ink-soft">
                Images are hosted on Cloudinary, never inside the message record.
              </dd>
            </div>
          </dl>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="fullName" className="field-label">
            Full name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            maxLength={50}
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            className="field"
            placeholder="John Doe"
          />
        </div>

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
            autoComplete="new-password"
            required
            minLength={5}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="field"
            placeholder="At least 5 characters"
          />
          <p className="mt-2 font-mono text-[11px] uppercase tracking-label text-ink-muted">
            Minimum 5 characters
          </p>
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          disabled={isSigningUp}
          aria-busy={isSigningUp}
        >
          {isSigningUp ? (
            <>
              <LoaderIcon className="spinner h-4 w-4" aria-hidden="true" />
              Creating account
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5 text-[13.5px] text-ink-soft">
        <span>Already have an account?</span>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center gap-2 border-b border-ink pb-1 font-mono text-[11px] uppercase tracking-label text-ink transition-colors duration-150 hover:border-clay hover:text-clay"
        >
          Sign in
          <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </AuthLayout>
  );
}

export default SignUpPage;
