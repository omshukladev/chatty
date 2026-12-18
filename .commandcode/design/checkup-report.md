# Chatty - checkup

**Date:** 2026-10-25
**Score:** 45 / 60
**Verdict:** Needs changes

## TL;DR

The paper-and-ink direction is coherent, readable, and visibly authored. The core chat surface is operable with a mouse and with a keyboard in Chrome, and no HIGH issue blocks it. Two gaps keep it from being ship-clean: the message scroll region and the tab control do not deliver the keyboard model and semantics they imply, and mobile form fields compute to 15px, which invites iOS Safari auto-zoom. A failed send also deletes the message and clears the draft.

Fix the accessibility cluster first, then the mobile input size, then the failed-send recovery.

## Vitals

| # | Vital | Score | Status | Evidence |
|---|---|---|---|---|
| 1 | Intentionality | 10/10 | Healthy | Distinct paper/ink tokens, serif display over a humanist UI face, mono registry labels, square portraits, ink and paper message notes. No default palette or stock component language remains. |
| 2 | Readability | 10/10 | Healthy | Body 15px at 1.55 line-height on a 68ch measure. Measured contrast: body 15.35:1, secondary 8.26:1, muted labels 4.92:1, message meta 8.32:1. |
| 3 | Usability | 5/10 | Watch | Failed sends remove the message and clear the composer, leaving only a transient toast. Timestamps show time only, so multi-day threads lose date context. |
| 4 | Responsiveness | 5/10 | Watch | No horizontal overflow at 2560, 1440, 1024, 768, 720, 390, or 320px. However, `.field` computes to 15px at 390px, below the 16px threshold that triggers iOS Safari zoom on focus. |
| 5 | Speed | 10/10 | Healthy | System font stacks only, no font requests and no image requests on the login route. Production assets: 347.66 KB JS (111.97 KB gzip), 21.59 KB CSS (5.32 KB gzip). No visible jank. Field performance not collected. |
| 6 | Accessibility | 5/10 | Watch | Focus ring is visible (2px clay) and the tab walk reaches every control, but the message scroller is unnamed, focus is lost after closing a conversation, and `role="tab"` has no arrow-key model. Chat page has no `h1`. |

**Total:** 45 / 60

Composition and prompt fidelity read healthy: this is an Operate surface with the conversation list, presence, thread, and composer in one desk; the name, category, and artifact all belong to a private messenger. No issues were raised against either.

## Findings

| # | Severity | Discipline | Location | Before | After | Why |
|---|---|---|---|---|---|---|
| 1 | MEDIUM | Accessibility | `frontend/src/components/ChatContainer.jsx:42-43` | The scrollable history is a plain `<div>` with `tabIndex=-1` and no name; `role="log" aria-label="Messages"` sits on the inner, non-scrollable wrapper. Chrome 132+ happens to focus the scroller, other engines do not guarantee it. | Move `role="log" aria-label="Messages" tabIndex={0}` onto the scroll container and leave the inner wrapper plain. | Keyboard users in some browsers cannot scroll history, and the region announces nothing when focused. |
| 2 | MEDIUM | Accessibility | `frontend/src/components/ChatHeader.jsx:51` + `frontend/src/pages/ChatPage.jsx:99` | Closing the conversation unmounts the close button. After Escape, `document.activeElement` is `BODY` (verified). | Remember the rail row that opened the conversation and return focus to it when the header unmounts. | Keyboard users lose their place and must restart the tab walk. |
| 3 | MEDIUM | Accessibility | `frontend/src/components/ActiveTabSwitch.jsx:7,17,27` | Two `role="tab"` buttons, both `tabIndex=0`, no key handlers. ArrowRight leaves focus and selection on Chats (verified). | Implement roving tabindex plus ArrowLeft, ArrowRight, Home, and End, or replace the tab roles with buttons using `aria-pressed`. | The tab role promises a keyboard model the surface does not deliver. |
| 4 | MEDIUM | Layout | `frontend/src/index.css:125` | `.field` applies `text-[15px]`, overriding the 16px base rule at `index.css:38`. The chat composer and both auth inputs compute to 15px at 390px (verified). | Use 16px below 640px and 15px at `sm` and above (`text-base sm:text-[15px]`, or a media rule on `.field`). | iOS Safari auto-zooms the viewport when a focused input is under 16px. |
| 5 | MEDIUM | Interaction | `frontend/src/store/useChatStore.js:81,100,102` + `frontend/src/components/MessageInput.jsx:30-33` | On failure, the optimistic note is filtered out and `toast.error` fires; the composer clears after `await sendMessage`. Verified against an unreachable API: notes went 24 to 25 to 24 and the composer ended empty. | Keep the failed message in the thread with a retry action and preserve the draft text. | The user loses what they wrote and must retype it. |
| 6 | MEDIUM | Interaction | `frontend/src/components/ChatContainer.jsx:70-73` | Each note renders `toLocaleTimeString(...)`. No date, no day divider. | Group messages by day with a dated divider, or show the date when the message is not from today. | A thread that spans days has no temporal context. |
| 7 | LOW | Accessibility | `frontend/src/pages/ChatPage.jsx:29` | The wordmark is a `<span>`; the chat page has 0 `h1` elements and headings start at `h2` (verified). | Make the wordmark the page `h1`, or add a visually appropriate `h1`. | Screen-reader heading navigation has no page root. |
| 8 | LOW | Interaction | `frontend/src/components/ActiveTabSwitch.jsx:7` + `frontend/src/components/ProfileHeader.jsx:23` | At 390px the tabs measure 42.5px tall and the avatar change button 42px; the floor is 44px. | Add `min-h-11` to the tabs and size the avatar button to 44px. | Two touch targets sit just under the comfortable floor. |

No HIGH findings. The escalation triggers were checked explicitly; none were confirmed.

## Considered but rejected

| Location | Candidate | Rejected because |
|---|---|---|
| `frontend/src/pages/LoginPage.jsx` / `frontend/src/store/useAuthStore.js` | Replace toast-only auth errors with field-level errors | The toast is `role="status"` with `aria-live="polite"` and is announced. The backend deliberately returns a generic "Invalid email or password", so attaching it to one field would be misleading. |
| `frontend/src/index.css:81` and `ChatContainer.jsx:70` | Raise 11px mono labels and timestamps to 12px | These are non-body labels with measured contrast of 4.92:1 on paper and 8.32:1 on ink. Raising them would cost the registry density without a demonstrated task gain. |
| `frontend/src/components/ChatsList.jsx` / `ContactList.jsx` | Add search or filtering | Not exercised with a large dataset in this pass. Adding it now would be scope creep; revisit when the list routinely exceeds a screen. |
| Accessibility tree root | The snapshot marks the page root as clickable | `document.querySelectorAll('[onclick]')` returns 0 and all actions are native buttons. The annotation is a tree-flattening artifact, not a control. |
| Login screenshot, submit button | Primary button reads clay instead of ink | This is the `:hover` state (`bg-clay-deep`) because the pointer remained over the button after the click. Resting styling is unchanged. |

## Verification

### Passed

- `NODE_ENV=production npm run build`: 347.66 KB JS (111.97 KB gzip), 21.59 KB CSS (5.32 KB gzip), built in 1.43s.
- `NODE_ENV=development npm run lint`: 0 errors, one pre-existing `react-hooks/exhaustive-deps` warning at `ChatContainer.jsx:28`.
- Contrast measured for 10 token pairs; all body, label, placeholder, and UI-boundary pairs meet 4.5:1 or 3:1 as applicable. Lowest text pair: muted labels at 4.92:1.
- Reflow at 2560, 1440, 1024, 768, 720, 390, and 320px: `document.documentElement.scrollWidth === innerWidth` at every width.
- Keyboard walk of 13 tab stops: sound toggle, logout, avatar change, both tabs, three conversations, close, message scroller, attach, composer. All controls reached. Focused control rendered `outline: solid 2px rgb(169, 68, 36)`.
- Disabled Send button is skipped in the tab order until text is present.
- ArrowRight on the Chats tab: focus and `aria-selected` unchanged.
- Escape from the focused Close button: focus lands on `BODY`.
- Reduced motion: `.note` computed `animation-name: none` under `prefers-reduced-motion: reduce`, and `note-in` under `no-preference`.
- Computed input size at 390px: 15px for the chat composer and both auth fields.
- Login failure toast: `role="status"`, `aria-live="polite"`, text "Login failed!".
- Failed send against an unreachable API: note count 24, then 25 with the optimistic note, then 24; composer value empty afterward.
- Login route: 0 font-file requests, 0 image requests, system font stacks on body and headings.
- Chat semantics: 0 `h1`, two `h2` headings (`Om Shukla`, `Ada Lovelace`); login has one `h1`.

### Not verified

- End-to-end send, Cloudinary upload, and socket delivery. No local MongoDB is available, so the backend was not started.
- Screen-reader announcement with an actual screen reader. Roles and names were inspected in the accessibility tree only.
- iOS Safari auto-zoom. Inferred from the computed 15px size; no iOS device was available.
- Programmatic smooth scroll under reduced motion. Headless Chrome did not animate `scrollIntoView({ behavior: "smooth" })` at all, so the runtime result could not be observed. Source at `ChatContainer.jsx:32` requests smooth scrolling unconditionally; verify manually in a real browser.
- Cross-browser focusability of the message scroller. Only Chrome was tested.
- CLS and field performance. No runtime metrics were collected.
- RTL rendering. The surface is English-only and no RTL locale was exercised.

## Verdict

**Needs changes.** No HIGH finding stands, so the surface is not blocked. The outstanding MEDIUM work is concentrated in accessibility and mobile form behavior, with two LOW polish items.

## Next modes

- `/design a11y` for findings 1, 2, 3, and 7.
- `/design responsive` for finding 4.
- `/design interaction` for findings 5, 6, and 8.
- `/design finish` once those are applied.
