function AuthLayout({ eyebrow, title, lede, panel, children }) {
  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[1.1fr_0.9fr]">
      {/* THE FORM SIDE */}
      <section className="flex flex-col px-6 py-8 sm:px-10 lg:px-16 xl:px-24">
        <header className="flex items-center justify-between">
          <span className="font-display text-[22px] leading-none tracking-[-0.02em]">
            Chatty<span className="text-clay">.</span>
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-label text-ink-muted sm:block">
            Private correspondence
          </span>
        </header>

        <div className="flex flex-1 items-center py-12">
          <div className="mx-auto w-full max-w-[30rem] lg:mx-0">
            <p className="label">{eyebrow}</p>
            <h1 className="mt-4 font-display text-[clamp(2rem,5vw,2.75rem)] leading-[1.05] tracking-[-0.02em] [text-wrap:balance]">
              {title}
            </h1>
            <p className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-ink-soft">
              {lede}
            </p>

            <div className="mt-10">{children}</div>
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-rule pt-4 font-mono text-[11px] uppercase tracking-label text-ink-muted">
          <span>AES-256-CBC at rest</span>
          <span>One-to-one</span>
        </footer>
      </section>

      {/* THE MARGIN NOTES */}
      <aside className="hidden flex-col justify-between border-s border-rule bg-clay-wash/50 px-12 py-10 lg:flex xl:px-16">
        <p className="label">Margin notes</p>
        <div className="enter-panel my-auto py-10">{panel}</div>
        <div className="space-y-2">
          <div className="h-px w-full bg-rule/70" />
          <div className="h-px w-2/3 bg-rule/70" />
          <p className="pt-3 font-mono text-[11px] uppercase tracking-label text-ink-muted">
            Kept between two people
          </p>
        </div>
      </aside>
    </div>
  );
}

export default AuthLayout;
