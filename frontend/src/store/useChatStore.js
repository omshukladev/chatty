import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { useAuthStore } from "./useAuthStore";
import { notifyNewMessage } from "../lib/notify";

const notificationSound =
  typeof Audio === "undefined" ? null : new Audio("/sounds/notification.mp3");

const makeTempId = () =>
  `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useChatStore = create((set, get) => ({
  allContacts: [],
  chats: [],
  messages: [],
  unreadCounts: {},
  activeTab: "chats",
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isSoundEnabled: JSON.parse(localStorage.getItem("isSoundEnabled")) === true,

  toggleSound: () => {
    const newValue = !get().isSoundEnabled;
    localStorage.setItem("isSoundEnabled", newValue);
    set({ isSoundEnabled: newValue });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  setSelectedUser: (user) =>
    set((state) => {
      const unreadCounts = { ...state.unreadCounts };
      if (user) delete unreadCounts[user._id];
      return { selectedUser: user, unreadCounts };
    }),

  // Keep a conversation at the head of the list when it is new or active
  upsertChat: (user) =>
    set((state) => ({
      chats: [user, ...state.chats.filter((chat) => chat._id !== user._id)],
    })),

  getAllContacts: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/contacts");
      set({ allContacts: res.data.data });
    } catch (err) {
      toast.error(err.response?.data?.data || "Failed to fetch contacts");
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMyChatPartners: async (silent = false) => {
    if (!silent) set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/chats");
      const serverChats = res.data.data;
      set((state) => {
        const serverIds = new Set(serverChats.map((chat) => chat._id));
        const localOnly = state.chats.filter((chat) => !serverIds.has(chat._id));
        const selectedUser = state.selectedUser
          ? serverChats.find((chat) => chat._id === state.selectedUser._id) ||
            state.selectedUser
          : null;
        return { chats: [...localOnly, ...serverChats], selectedUser };
      });
    } catch (err) {
      if (!silent) toast.error(err.response?.data?.data || "Failed to fetch chats");
    } finally {
      if (!silent) set({ isUsersLoading: false });
    }
  },

  getMessagesByUserId: async (userId, options = {}) => {
    if (!userId) return;

    const silent = Boolean(options.silent);
    if (!silent) set({ isMessagesLoading: true });

    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      const serverMessages = res.data.data;

      set((state) => {
        const serverIds = new Set(serverMessages.map((message) => message._id));
        // Keep messages that are still uploading or failed for this thread
        const unsent = state.messages.filter(
          (message) =>
            message.receiverId === userId &&
            (message.isPending || message.isFailed) &&
            !serverIds.has(message._id)
        );
        const merged = [...serverMessages, ...unsent];
        const unchanged =
          merged.length === state.messages.length &&
          merged.every(
            (message, index) => message._id === state.messages[index]._id
          );

        return unchanged ? {} : { messages: merged };
      });
    } catch (err) {
      if (!silent) {
        toast.error(err.response?.data?.data?.message || "Something went wrong");
      }
    } finally {
      if (!silent) set({ isMessagesLoading: false });
    }
  },

  sendMessage: async (payload, options = {}) => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const { authUser } = useAuthStore.getState();
    const text = (payload?.text || "").trim();
    const imageFile = payload?.imageFile || null;
    const imagePreview = payload?.imagePreview || null;

    if (!text && !imageFile && !imagePreview) return;

    const retry = Boolean(options.retry);
    const tempId = options.tempId || makeTempId();

    // A new conversation belongs in the list before the upload finishes
    get().upsertChat(selectedUser);

    if (retry) {
      set((state) => ({
        messages: state.messages.map((message) =>
          message._id === tempId
            ? { ...message, isFailed: false, isPending: true }
            : message
        ),
      }));
    } else {
      const optimisticMessage = {
        _id: tempId,
        senderId: authUser._id,
        receiverId: selectedUser._id,
        text,
        images: imagePreview,
        createdAt: new Date().toISOString(),
        isOptimistic: true,
        isPending: true,
        isFailed: false,
        _text: text,
        _file: imageFile,
      };

      set((state) => ({ messages: [...state.messages, optimisticMessage] }));
    }

    const formData = new FormData();
    if (text) formData.append("text", text);
    if (imageFile) formData.append("images", imageFile);

    try {
      const res = await axiosInstance.post(
        `/messages/send/${selectedUser._id}`,
        formData
      );

      const serverMessage = res.data.data;

      set((state) => ({
        messages: state.messages.map((message) =>
          message._id === tempId ? serverMessage : message
        ),
      }));
    } catch (err) {
      set((state) => ({
        messages: state.messages.map((message) =>
          message._id === tempId
            ? { ...message, isFailed: true, isPending: false }
            : message
        ),
      }));
      toast.error(err.response?.data?.message || "Message not sent");
    }
  },

  retryMessage: async (message) => {
    if (!message?.isFailed) return;

    const { selectedUser } = get();
    if (!selectedUser || message.receiverId !== selectedUser._id) return;

    let imageFile = message._file || null;

    if (!imageFile && typeof message.images === "string" && message.images.startsWith("data:")) {
      try {
        const response = await fetch(message.images);
        const blob = await response.blob();
        imageFile = new File([blob], "image.jpg", { type: blob.type });
      } catch {
        imageFile = null;
      }
    }

    return get().sendMessage(
      {
        text: message._text || message.text || "",
        imageFile,
        imagePreview: message.images || null,
      },
      { retry: true, tempId: message._id }
    );
  },

  handleIncomingMessage: (incoming) => {
    if (!incoming?._id) return;

    const { authUser } = useAuthStore.getState();
    if (!authUser) return;

    const senderId = incoming.senderId;
    if (senderId === authUser._id) return;

    const state = get();
    const sender =
      incoming.sender ||
      state.chats.find((chat) => chat._id === senderId) ||
      state.allContacts.find((contact) => contact._id === senderId) || {
        _id: senderId,
        fullName: "New message",
        profilePic: "",
      };

    get().upsertChat(sender);

    const isSelected = state.selectedUser?._id === senderId;

    if (isSelected) {
      set((current) => {
        if (current.messages.some((message) => message._id === incoming._id)) {
          return {};
        }
        return { messages: [...current.messages, incoming] };
      });
    } else {
      set((current) => ({
        unreadCounts: {
          ...current.unreadCounts,
          [senderId]: (current.unreadCounts[senderId] || 0) + 1,
        },
      }));

      const rawText = incoming.text?.trim();
      const hasImage = Array.isArray(incoming.images)
        ? incoming.images.length > 0
        : Boolean(incoming.images);
      const preview = rawText
        ? `${rawText.slice(0, 80)}${rawText.length > 80 ? "…" : ""}`
        : hasImage
          ? "Sent an image"
          : "New message";

      notifyNewMessage({
        sender,
        preview,
        onOpen: () => {
          get().setActiveTab("chats");
          get().setSelectedUser(sender);
        },
      });
    }

    if (notificationSound && get().isSoundEnabled) {
      notificationSound.currentTime = 0;
      notificationSound.play().catch(() => {});
    }
  },
}));
