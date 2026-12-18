import toast from "react-hot-toast";
import { ArrowUpRightIcon } from "lucide-react";

function NewMessageToast({ toastId, sender, preview, onOpen }) {
  const handleOpen = () => {
    onOpen();
    toast.dismiss(toastId);
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      className="pointer-events-auto flex w-[min(86vw,340px)] items-center gap-3 rounded-sm border border-[#4A443B] bg-ink p-3 text-start text-paper-raised shadow-[0_18px_40px_rgba(25,23,20,0.28)] transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-[#6E6557] active:scale-[0.99]"
      aria-label={`Open conversation with ${sender.fullName}. ${preview}`}
    >
      <span className="portrait h-10 w-10">
        <img src={sender.profilePic || "/avatar.png"} alt="" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-mono text-[10px] uppercase tracking-label text-clay-light">
          New message
        </span>
        <span className="mt-0.5 block truncate text-[14px] font-medium text-paper-raised">
          {sender.fullName}
        </span>
        <span className="mt-0.5 block truncate text-[12.5px] text-[#b8b0a1]">
          {preview}
        </span>
      </span>

      <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-[#b8b0a1]" aria-hidden="true" />
    </button>
  );
}

export default NewMessageToast;
