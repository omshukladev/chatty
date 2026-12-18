import { useRef, useState } from "react";
import useKeyboardSound from "../hooks/useKeyboardSound";
import { useChatStore } from "../store/useChatStore";
import toast from "react-hot-toast";
import { ImageIcon, SendIcon, XIcon } from "lucide-react";

function MessageInput() {
  const { playRandomKeyStrokeSound } = useKeyboardSound();
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const { sendMessage, isSoundEnabled } = useChatStore();

  const resetComposer = () => {
    setText("");
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = (e) => {
    e.preventDefault();

    const trimmedText = text.trim();
    if (!trimmedText && !imageFile) return;
    if (isSoundEnabled) playRandomKeyStrokeSound();

    // Hand the content to the store before clearing, so the pending note
    // can show the text and local image while the upload runs.
    sendMessage({ text: trimmedText, imageFile, imagePreview });
    resetComposer();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
      setImageFile(file);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="shrink-0 border-t border-rule bg-paper px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-prose">
        {imagePreview && (
          <div className="mb-3 flex items-center">
            <div className="relative">
              <img
                src={imagePreview}
                alt="Attachment preview"
                className="h-20 w-20 rounded-sm border border-rule object-cover"
              />
              <button
                type="button"
                onClick={removeImage}
                className="absolute -end-2 -top-2 flex h-7 w-7 items-center justify-center rounded-sm border border-rule bg-paper-raised text-ink-soft transition-colors duration-150 hover:text-clay"
                aria-label="Remove attachment"
                title="Remove attachment"
              >
                <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`icon-btn border ${
              imageFile ? "border-clay text-clay" : "border-rule"
            }`}
            aria-label="Attach an image"
            title="Attach an image"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <label htmlFor="composer" className="sr-only">
              Message text
            </label>
            <input
              id="composer"
              name="message"
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (isSoundEnabled) playRandomKeyStrokeSound();
              }}
              className="field"
              placeholder="Write a message"
              maxLength={2000}
              autoComplete="off"
              enterKeyHint="send"
            />
          </div>

          <button
            type="submit"
            disabled={!text.trim() && !imageFile}
            aria-label="Send message"
            title="Send message"
            className="inline-flex h-[44px] w-12 shrink-0 items-center justify-center rounded-sm bg-ink text-paper-raised transition-[background-color,transform] duration-150 hover:bg-clay-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SendIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-label text-ink-muted">
          <span>Enter sends</span>
          <span className="tabular-nums">{text.length > 0 ? `${text.length}/2000` : ""}</span>
        </div>
      </div>
    </div>
  );
}

export default MessageInput;
