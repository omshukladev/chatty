const NoConversationPlaceholder = () => {
  return (
    <div className="flex h-full items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-prose">
        <p className="label">Workspace</p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.08] tracking-[-0.02em] [text-wrap:balance]">
          No conversation open.
        </h2>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-ink-soft">
          Choose a conversation from the list, or open Contacts to write to
          someone new. Nothing is selected until you decide it is.
        </p>
        <div className="mt-8 h-px w-24 bg-rule" />
        <p className="mt-4 font-mono text-[11px] uppercase tracking-label text-ink-muted">
          Select a name to begin
        </p>
      </div>
    </div>
  );
};

export default NoConversationPlaceholder;
