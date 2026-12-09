# Continue button

A paper-plane control that sits immediately left of the composer's Send button.
Clicking it sends the configured text (`继续` by default) to the current session, so
the assistant continues without you typing it. The text is editable in
Settings → General.

- **Where it is** — inside the composer's right control group, ordered after the
  model selector so it lands last in that group, which puts it directly left of
  Send (Send is a sibling of the group, not of this slot). Dressed exactly like
  the Send circle: same 34px, same fill token, same on-colour ink, same hover.
  The model chip and Send keep their positions.
- **What it sends** — one ordinary user message with the configured text (`继续` by
  default), always with the `queue` delivery mode: it appends to a running turn, or
  starts the next turn when the session is idle. Unlike Send, it does not follow the
  busy-Enter Queue/Steer preference. The message is a normal turn, so it costs the
  usual model request.
- **Changing the text** — Settings → General → 继续按钮 holds one field for it (the
  `settings.general.item` slot, which the settings shell stacks into that section).
  The value is stored browser-local under `dsh.continue-button.send-text`, the way
  the other UI plugins keep their preferences; an empty field means the default
  `继续`. The next click uses the new text and the tooltip follows it.
- **The motion** — press compresses the circle and the plane dips back, then flies
  out along an arc with two fading streaks (620ms). Once the Host accepts the
  message the circle turns success green, a check draws itself and a thin ring
  spreads; after ~0.7s the plane springs back in from the lower left. A failed
  send skips the check and returns to the plane. With reduced motion requested,
  the states still change but nothing flies.
- **When it is hidden** — in a blank session (nothing sent yet), in a removed
  session, in a one-shot child session that accepts no further message, or when
  this page may not prompt the session. A failed turn is *not* one of them: the
  Host may swap its Send circle for a retry ▶, and this button stays put beside
  it, since the two do different things (Host retries the failed turn with no
  new text; this one sends your configured text as a fresh message).
- **While sending** — the control disables itself until the Host answers, and the
  message shows as pending in the transcript. A refused or failed send surfaces
  the composer's ordinary prompt error; nothing is retried automatically.
- **Focus** — clicking it keeps the caret in the draft, like the composer's own
  controls.

The button only reads and prompts the session it is rendered for; it stores
nothing and sends no data anywhere else. Turning the bundle off removes the
button and leaves the rest of the composer unchanged.
