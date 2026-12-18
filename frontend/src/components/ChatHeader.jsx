import { XIcon } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";

function ChatHeader() {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const isOnline = onlineUsers.includes(selectedUser._id);

  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === "Escape") setSelectedUser(null);
    };

    window.addEventListener("keydown", handleEscKey);

    // cleanup function
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [setSelectedUser]);

  return (
    <div className="flex items-center border-b border-rule px-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-16 w-full max-w-prose items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="portrait h-9 w-9">
            <img src={selectedUser.profilePic || "/avatar.png"} alt="" />
            <span className="presence" data-online={isOnline ? "true" : "false"} />
          </span>

          <div className="min-w-0">
            <h2 className="truncate font-display text-[18px] leading-tight tracking-[-0.01em]">
              {selectedUser.fullName}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-label text-ink-muted">
              <span className={isOnline ? "text-moss" : "text-ink-muted"}>
                {isOnline ? "Online" : "Offline"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[11px] uppercase tracking-label text-ink-muted lg:block">
            Esc to close
          </span>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSelectedUser(null)}
            aria-label="Close conversation"
            title="Close conversation"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChatHeader;
