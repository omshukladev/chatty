import { useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import NoChatsFound from "./NoChatsFound";
import { useAuthStore } from "../store/useAuthStore";

function ChatsList() {
  const {
    getMyChatPartners,
    chats,
    isUsersLoading,
    setSelectedUser,
    selectedUser,
    unreadCounts,
  } = useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getMyChatPartners();
  }, [getMyChatPartners]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;
  if (chats.length === 0) return <NoChatsFound />;

  return (
    <ul className="divide-y divide-rule/70">
      {chats.map((chat, index) => {
        const isOnline = onlineUsers.includes(chat._id);
        const unread = unreadCounts[chat._id] || 0;

        return (
          <li key={chat._id}>
            <button
              type="button"
              onClick={() => setSelectedUser(chat)}
              aria-current={selectedUser?._id === chat._id ? "true" : undefined}
              aria-label={`Open conversation with ${chat.fullName}${
                unread
                  ? `, ${unread} unread message${unread === 1 ? "" : "s"}`
                  : ""
              }`}
              className="rail-item"
            >
              <span className="portrait h-10 w-10">
                <img src={chat.profilePic || "/avatar.png"} alt="" />
                <span className="presence" data-online={isOnline ? "true" : "false"} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium text-ink">
                  {chat.fullName}
                </span>
                <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-label text-ink-muted">
                  {isOnline ? "Online" : "Away"}
                </span>
              </span>

              {unread > 0 ? (
                <span
                  className="inline-flex min-w-5 items-center justify-center rounded-[1px] bg-clay px-1 py-0.5 font-mono text-[10px] tabular-nums text-paper-raised"
                  aria-hidden="true"
                >
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : (
                <span
                  className="font-mono text-[11px] tabular-nums text-ink-muted"
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default ChatsList;
