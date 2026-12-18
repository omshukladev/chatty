import { useChatStore } from "../store/useChatStore";

function ActiveTabSwitch() {
  const { activeTab, setActiveTab, unreadCounts } = useChatStore();
  const totalUnread = Object.values(unreadCounts).reduce(
    (total, count) => total + count,
    0
  );

  const tabClass = (tab) =>
    `-mb-px min-h-11 flex-1 border-b-2 px-4 py-3 font-mono text-[11px] uppercase tracking-label transition-colors duration-150 ${
      activeTab === tab
        ? "border-ink text-ink"
        : "border-transparent text-ink-muted hover:text-ink"
    }`;

  return (
    <div className="flex border-b border-rule" role="tablist" aria-label="Conversation lists">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "chats"}
        onClick={() => setActiveTab("chats")}
        className={tabClass("chats")}
      >
        Chats
        {totalUnread > 0 && (
          <>
            <span
              className="ms-2 inline-flex min-w-4 items-center justify-center rounded-[1px] bg-clay px-1 font-mono text-[10px] tracking-normal text-paper-raised"
              aria-hidden="true"
            >
              {totalUnread > 9 ? "9+" : totalUnread}
            </span>
            <span className="sr-only">
              {totalUnread} unread {totalUnread === 1 ? "message" : "messages"}
            </span>
          </>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "contacts"}
        onClick={() => setActiveTab("contacts")}
        className={tabClass("contacts")}
      >
        Contacts
      </button>
    </div>
  );
}

export default ActiveTabSwitch;
