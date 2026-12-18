import { useEffect } from "react";
import { LogOutIcon, Volume2Icon, VolumeOffIcon } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";

import ProfileHeader from "../components/ProfileHeader";
import ActiveTabSwitch from "../components/ActiveTabSwitch";
import ChatsList from "../components/ChatsList";
import ContactList from "../components/ContactList";
import ChatContainer from "../components/ChatContainer";
import NoConversationPlaceholder from "../components/NoConversationPlaceholder";

const mouseClickSound = new Audio("/sounds/mouse-click.mp3");

function ChatPage() {
  const { activeTab, selectedUser, isSoundEnabled, toggleSound, handleIncomingMessage } =
    useChatStore();
  const { logout, onlineUsers, socket } = useAuthStore();

  useEffect(() => {
    if (!socket) return;

    socket.on("newMessage", handleIncomingMessage);

    return () => socket.off("newMessage", handleIncomingMessage);
  }, [socket, handleIncomingMessage]);

  // Catch up with DB state after a reconnect and whenever the tab returns.
  useEffect(() => {
    let lastResync = 0;

    const resync = (force = false) => {
      const now = Date.now();
      if (!force && now - lastResync < 2000) return;
      lastResync = now;

      const chatState = useChatStore.getState();
      chatState.getMyChatPartners(true);
      if (chatState.selectedUser) {
        chatState.getMessagesByUserId(chatState.selectedUser._id, { silent: true });
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") resync();
    };

    window.addEventListener("focus", handleVisibility);
    document.addEventListener("visibilitychange", handleVisibility);

    let handleConnect;
    if (socket) {
      handleConnect = () => resync(true);
      socket.on("connect", handleConnect);
      if (socket.connected) resync(true);
    }

    return () => {
      window.removeEventListener("focus", handleVisibility);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (socket && handleConnect) socket.off("connect", handleConnect);
    };
  }, [socket]);

  const handleSoundToggle = () => {
    mouseClickSound.currentTime = 0;
    mouseClickSound.play().catch(() => {});
    toggleSound();
  };

  return (
    <div className="flex h-[100dvh] flex-col">
      {/* MASTHEAD */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-rule px-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-[22px] leading-none tracking-[-0.02em]">
            Chatty<span className="text-clay">.</span>
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-label text-ink-muted sm:block">
            Private correspondence
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <span className="me-1 hidden font-mono text-[11px] uppercase tracking-label text-ink-muted sm:block">
            {onlineUsers.length} online
          </span>

          <button
            type="button"
            className="icon-btn"
            onClick={handleSoundToggle}
            aria-pressed={isSoundEnabled}
            aria-label={isSoundEnabled ? "Mute interface sounds" : "Enable interface sounds"}
            title={isSoundEnabled ? "Mute interface sounds" : "Enable interface sounds"}
          >
            {isSoundEnabled ? (
              <Volume2Icon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeOffIcon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={logout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOutIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* DESK */}
      <div className="flex min-h-0 flex-1">
        {/* LEFT RAIL */}
        <aside
          className={`${
            selectedUser ? "hidden md:flex" : "flex"
          } w-full shrink-0 flex-col border-e border-rule bg-paper md:w-[336px] lg:w-[360px]`}
        >
          <ProfileHeader />

          <ActiveTabSwitch />

          <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
            {activeTab === "chats" ? <ChatsList /> : <ContactList />}
          </div>

          <div className="flex items-center justify-between border-t border-rule px-4 py-3">
            <span className="label">Encrypted at rest</span>
            <span className="font-mono text-[11px] uppercase tracking-label text-ink-muted">
              AES-256-CBC
            </span>
          </div>
        </aside>

        {/* CONVERSATION */}
        <section
          className={`${
            selectedUser ? "flex" : "hidden md:flex"
          } min-w-0 flex-1 flex-col bg-paper`}
        >
          {selectedUser ? <ChatContainer /> : <NoConversationPlaceholder />}
        </section>
      </div>
    </div>
  );
}

export default ChatPage;
