function PageLoader() {
  return (
    <div className="paper-grain flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-paper">
      <p className="relative z-10 font-display text-[24px] tracking-[-0.02em]">
        Chatty<span className="text-clay">.</span>
      </p>
      <div className="relative z-10 h-px w-24 overflow-hidden bg-rule">
        <div className="loading-line" />
      </div>
      <p className="relative z-10 label">Restoring session</p>
    </div>
  );
}

export default PageLoader;
