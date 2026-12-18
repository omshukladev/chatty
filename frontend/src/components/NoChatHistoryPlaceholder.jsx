const NoChatHistoryPlaceholder = ({ name }) => {
  return (
    <div className="py-16">
      <p className="label">No letters yet</p>
      <h3 className="mt-3 font-display text-[clamp(1.6rem,3.4vw,2rem)] leading-[1.1] tracking-[-0.02em] [text-wrap:balance]">
        The first line is yours.
      </h3>
      <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-soft">
        Start the conversation with {name}. Messages are encrypted before they
        are written to the database.
      </p>
      <div className="mt-8 h-px w-16 bg-rule" />
    </div>
  );
};

export default NoChatHistoryPlaceholder;
