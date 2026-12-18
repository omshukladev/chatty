import { useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import NoChatsFound from "./NoChatsFound";
import { useAuthStore } from "../store/useAuthStore";

function ContactList() {
  const { getAllContacts, allContacts, isUsersLoading, setSelectedUser, selectedUser } =
    useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;
  if (allContacts.length === 0) return <NoChatsFound />;

  return (
    <ul className="divide-y divide-rule/70">
      {allContacts.map((contact) => {
        const isOnline = onlineUsers.includes(contact._id);

        return (
          <li key={contact._id}>
            <button
              type="button"
              onClick={() => setSelectedUser(contact)}
              aria-current={selectedUser?._id === contact._id ? "true" : undefined}
              aria-label={`Start a conversation with ${contact.fullName}`}
              className="rail-item"
            >
              <span className="portrait h-10 w-10">
                <img src={contact.profilePic || "/avatar.png"} alt="" />
                <span className="presence" data-online={isOnline ? "true" : "false"} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium text-ink">
                  {contact.fullName}
                </span>
                <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-label text-ink-muted">
                  {isOnline ? "Online" : "Away"}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default ContactList;
