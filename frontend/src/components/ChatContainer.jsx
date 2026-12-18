import { useEffect, useRef } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import ChatHeader from "./ChatHeader";
import NoChatHistoryPlaceholder from "./NoChatHistoryPlaceholder";
import MessageInput from "./MessageInput";
import MessagesLoadingSkeleton from "./MessagesLoadingSkeleton";

function ChatContainer() {
  const {
    selectedUser,
    getMessagesByUserId,
    retryMessage,
    messages,
    isMessagesLoading,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);
  const selectedUserId = selectedUser?._id;

  useEffect(() => {
    if (!selectedUserId) return;

    getMessagesByUserId(selectedUserId);
  }, [selectedUserId, getMessagesByUserId]);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  if (!selectedUser) return <NoChatHistoryPlaceholder name="Select a chat" />;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatHeader />

      <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-prose" role="log" aria-label="Messages">
          {isMessagesLoading ? (
            <MessagesLoadingSkeleton />
          ) : messages.length === 0 ? (
            <NoChatHistoryPlaceholder name={selectedUser.fullName} />
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isMine = msg.senderId === authUser._id;
                const isPending = Boolean(msg.isPending);
                const isFailed = Boolean(msg.isFailed);
                const attachment = Array.isArray(msg.images) ? msg.images[0] : msg.images;

                return (
                  <article
                    key={msg._id}
                    className={`note enter-note ${isMine ? "note-mine" : "note-them"} ${
                      isFailed ? "note-failed" : ""
                    }`}
                  >
                    {attachment && (
                      <img
                        src={attachment}
                        alt="Shared attachment"
                        className="mb-2 max-h-64 w-auto max-w-full rounded-[1px] border border-rule object-cover"
                      />
                    )}

                    {msg.text && typeof msg.text === "string" && (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    )}

                    <span className="note-meta">
                      {isFailed ? (
                        <>
                          Not sent ·{" "}
                          <button
                            type="button"
                            onClick={() => retryMessage(msg)}
                            aria-label="Retry sending this message"
                            className="relative underline decoration-1 underline-offset-2 after:absolute after:-inset-3 after:content-[''] hover:text-paper-raised focus-visible:outline-[#FAF6EE]"
                          >
                            Retry
                          </button>
                        </>
                      ) : isPending ? (
                        "Sending"
                      ) : (
                        new Date(msg.createdAt).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      )}
                    </span>
                  </article>
                );
              })}
              <div ref={messageEndRef} />
            </div>
          )}
        </div>
      </div>

      <MessageInput />
    </div>
  );
}

export default ChatContainer;
