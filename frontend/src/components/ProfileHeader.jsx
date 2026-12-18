import { useRef } from "react";
import { useAuthStore } from "../store/useAuthStore";

function ProfileHeader() {
  const { authUser, updateProfile } = useAuthStore();
  const fileInputRef = useRef(null);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onloadend = async () => {
      const base64Image = reader.result;
      await updateProfile({ profilePic: base64Image });
    };
  };

  return (
    <div className="flex items-center gap-3 border-b border-rule px-4 py-4">
      <div className="portrait h-12 w-12">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group relative block h-full w-full rounded-[1px]"
          aria-label="Change profile picture"
          title="Change profile picture"
        >
          <img
            src={authUser.profilePic || "/avatar.png"}
            alt={`${authUser.fullName} profile picture`}
            className="h-full w-full rounded-[1px] object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-ink/70 font-mono text-[10px] uppercase tracking-label text-paper-raised opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            Replace
          </span>
        </button>

        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageUpload}
          className="hidden"
        />

        <span className="presence" data-online="true" aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="label">Signed in as</p>
        <h2 className="mt-1 truncate font-display text-[17px] leading-tight tracking-[-0.01em]">
          {authUser.fullName}
        </h2>
      </div>
    </div>
  );
}

export default ProfileHeader;
