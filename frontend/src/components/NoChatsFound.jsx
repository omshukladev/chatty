import { ArrowRightIcon } from "lucide-react";
import { useChatStore } from "../store/useChatStore";

function NoChatsFound() {
  const { setActiveTab } = useChatStore();

  return (
    <div className="px-6 py-12">
      <p className="label">Empty</p>
      <h4 className="mt-3 font-display text-[22px] leading-tight tracking-[-0.01em]">
        No conversations yet
      </h4>
      <p className="mt-2 max-w-[34ch] text-[14px] leading-relaxed text-ink-soft">
        Open a contact to write the first message. The thread will appear here.
      </p>
      <button
        type="button"
        onClick={() => setActiveTab("contacts")}
        className="mt-5 inline-flex min-h-11 items-center gap-2 border-b border-ink pb-1 font-mono text-[11px] uppercase tracking-label text-ink transition-colors duration-150 hover:border-clay hover:text-clay"
      >
        Browse contacts
        <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
      </button>
    </div>
  );
}

export default NoChatsFound;
