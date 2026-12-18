import toast from "react-hot-toast";
import NewMessageToast from "../components/NewMessageToast";

export function notifyNewMessage({ sender, preview, onOpen }) {
  toast.custom(
    (toastInstance) => (
      <NewMessageToast
        toastId={toastInstance.id}
        sender={sender}
        preview={preview}
        onOpen={onOpen}
      />
    ),
    { id: `message-${sender._id}`, duration: 5000 }
  );
}
