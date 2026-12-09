/**
 * Continue button: a paper-plane control sitting immediately left of the composer's
 * Send button. One click sends the configured text (继续 by default) to the current
 * session, so the assistant keeps going. The text is editable in Settings → General.
 *
 * Plain-JS client bundle in the module-loader factory form (no build step):
 * `require('react')` resolves against the shell's shared module table.
 */
window.__ModuleLoader__.load({
  id: '@local/continue-button',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace owned by this plugin. */
    const NS = 'continue-button'
    /** Text sent when the reader has not chosen another one. */
    const DEFAULT_TEXT = '继续'
    /** Delivery mode; the Host turns a queue item into the next turn. */
    const MODE = 'queue'
    /** Plane flight; matches the keyframes below. */
    const FLY_MS = 620
    /** How long the landed check stays before the plane springs back. */
    const HOLD_MS = 700
    /** Where the reader's chosen text lives. Browser-local, like the other UI plugins. */
    const STORAGE_KEY = 'dsh.continue-button.send-text'
    /** Longest text the field accepts, so the payload stays one short message. */
    const MAX_TEXT = 200

    const zh = {
      'button.title': '发送「{text}」',
      'button.aria': '发送「{text}」给当前会话',
      'settings.title': '继续按钮',
      'settings.description': '点击输入框右侧的按钮时发送给助手的内容。留空则使用默认的「继续」。',
      'settings.placeholder': DEFAULT_TEXT,
      'settings.input.aria': '继续按钮发送的内容',
    }
    const en = {
      'button.title': 'Send “{text}”',
      'button.aria': 'Send “{text}” to this session',
      'settings.title': 'Continue button',
      'settings.description': 'The text the button beside the message box sends to the assistant. Leave it empty to use the default, 继续.',
      'settings.placeholder': DEFAULT_TEXT,
      'settings.input.aria': 'Text sent by the Continue button',
    }

    /**
     * Read the stored text, falling back to the default.
     * @returns {string} the text to send.
     */
    function readSendText() {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        if (typeof stored === 'string' && stored.trim() !== '') return stored
      } catch (_error) {
        // Private mode or a blocked store: the default still works.
      }
      return DEFAULT_TEXT
    }

    let currentText = readSendText()
    const listeners = new Set()

    /** @returns {string} the text the button sends right now. */
    function getSendText() {
      return currentText
    }

    /**
     * Store a new text and tell every reader.
     * @param {string} next - candidate text; blank falls back to the default.
     */
    function setSendText(next) {
      const value = typeof next === 'string' && next.trim() !== '' ? next : DEFAULT_TEXT
      currentText = value
      try {
        window.localStorage.setItem(STORAGE_KEY, value)
      } catch (_error) {
        // Keep the in-memory value; the setting simply will not survive a restart.
      }
      for (const listener of listeners) listener()
    }

    /**
     * Subscribe to text changes.
     * @param {() => void} listener - called after every change.
     * @returns {() => void} unsubscribe.
     */
    function subscribeSendText(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }

    /** @returns {string} the current text, re-rendering the caller on change. */
    function useSendText() {
      return React.useSyncExternalStore(subscribeSendText, getSendText, getSendText)
    }

    const CSS = `
/* Sits in the composer's right control group. The slot renders before the model
   chip, so the order property moves it after that chip: the last item of the
   group, which puts it immediately left of the Send button (Send is a sibling of
   the group, not of this slot). Dressed exactly like the Send circle — same
   34px, same fill token, same on-colour ink — so the pair reads as one family. */
.dsh-continue-fab {
  order: 1;
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  box-sizing: border-box;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-button-info-fill);
  color: var(--dsw-alias-label-on-color);
  cursor: pointer;
  /* Same seat as the Send circle, which opts out of the row's 2px shift. */
  transform: translateY(-2px);
  /* Centre it between the model chip and Send. The chip is one group gap away
     (12px), but Send is two away: the host's empty activity wrapper still counts
     as a flex item, so that side reads 24px. Shifting 6px right evens them at
     18/18 without moving the model chip or Send (the two margins cancel). */
  margin-left: 6px;
  margin-right: -6px;
  transition: background-color 100ms ease, transform 120ms ease;
}
@media (hover: hover) {
  .dsh-continue-fab:hover:not(:disabled) {
    background: var(--dsw-alias-button-info-hover);
  }
}
.dsh-continue-fab:active:not(:disabled) {
  transform: translateY(-2px) scale(0.94, 0.91);
}
.dsh-continue-fab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dsh-continue-fab:disabled {
  cursor: progress;
}
/* Sending keeps the full fill rather than the disabled fade, like Send does. */
.dsh-continue-fab[data-phase="flying"] {
  background: var(--dsw-alias-button-info-fill);
  transform: translateY(-2px) scale(0.94, 0.91);
}
.dsh-continue-fab[data-phase="done"] {
  background: var(--dsw-alias-state-success-primary);
  transform: translateY(-2px);
}

.dsh-continue-fab__plane,
.dsh-continue-fab__check {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.dsh-continue-fab__plane { opacity: 1; }
.dsh-continue-fab__check { opacity: 0; }
.dsh-continue-fab__check path { stroke-dasharray: 24; }

/* Press: the plane dips back first, then leaves along an arc with two streaks. */
.dsh-continue-fab[data-phase="flying"] .dsh-continue-fab__plane {
  animation: dsh-plane-fly 620ms cubic-bezier(0.42, 0, 0.58, 1) forwards;
}
/* Landing back: springs in from the lower left. */
.dsh-continue-fab[data-phase="idle"] .dsh-continue-fab__plane {
  animation: dsh-plane-return 460ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.dsh-continue-fab[data-phase="done"] .dsh-continue-fab__plane { opacity: 0; }
.dsh-continue-fab[data-phase="done"] .dsh-continue-fab__check {
  opacity: 1;
  animation: dsh-check-in 180ms ease-out both;
}
.dsh-continue-fab[data-phase="done"] .dsh-continue-fab__check path {
  animation: dsh-check-draw 320ms ease-out 90ms both;
}

.dsh-continue-fab__trails {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.dsh-continue-fab__trail {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 10px;
  height: 2px;
  margin: -1px 0 0 -1px;
  border-radius: 2px;
  background: currentColor;
  transform-origin: left center;
  animation: dsh-trail 620ms ease-out both;
}
.dsh-continue-fab__trail--b {
  width: 7px;
  animation-delay: 70ms;
}
.dsh-continue-fab__ring {
  position: absolute;
  inset: -2px;
  border-radius: 999px;
  border: 2px solid var(--dsw-alias-state-success-primary);
  pointer-events: none;
  animation: dsh-ring-out 640ms ease-out both;
}

@keyframes dsh-plane-fly {
  0%   { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
  16%  { transform: translate(-3px, 3px) rotate(-10deg) scale(0.9); opacity: 1; }
  100% { transform: translate(30px, -34px) rotate(28deg) scale(0.72); opacity: 0; }
}
@keyframes dsh-plane-return {
  0%   { transform: translate(-11px, 12px) rotate(-18deg) scale(0.6); opacity: 0; }
  100% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
}
@keyframes dsh-trail {
  0%   { opacity: 0; transform: translate(0, 0) rotate(-32deg) scaleX(0.3); }
  22%  { opacity: 0.55; }
  100% { opacity: 0; transform: translate(19px, -22px) rotate(-32deg) scaleX(1); }
}
@keyframes dsh-check-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes dsh-check-draw {
  from { stroke-dashoffset: 24; }
  to   { stroke-dashoffset: 0; }
}
@keyframes dsh-ring-out {
  from { opacity: 0.6; transform: scale(0.8); }
  to   { opacity: 0; transform: scale(1.7); }
}

/* Reduced motion: no flight, no ring, no spring — the state still changes. */
@media (prefers-reduced-motion: reduce) {
  .dsh-continue-fab,
  .dsh-continue-fab * {
    animation: none !important;
    transition: none !important;
  }
  .dsh-continue-fab[data-phase="flying"] .dsh-continue-fab__plane { opacity: 1; }
  .dsh-continue-fab[data-phase="done"] .dsh-continue-fab__plane { opacity: 0; }
  .dsh-continue-fab[data-phase="done"] .dsh-continue-fab__check { opacity: 1; }
}

/* Settings → General row: same metrics as the shipped preference rows (title and
   description on the left, the control on the right). */
.dsh-continue-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}
.dsh-continue-row__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 48px;
}
.dsh-continue-row__title {
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.dsh-continue-row__desc {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-continue-row__input {
  flex: none;
  width: 200px;
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
}
.dsh-continue-row__input::placeholder {
  color: var(--dsw-alias-label-tertiary);
}
@media (max-width: 767px) {
  .dsh-continue-row__text { padding-right: 16px; }
  .dsh-continue-row__input { width: 140px; }
}
`

    /**
     * Read one localized string, falling back to the built-in copy.
     * @param {unknown} t - locale translate function from the slot props.
     * @param {string} key - dictionary key.
     * @param {string} fallback - text used when the dictionary is unavailable.
     * @returns {string} display text.
     */
    function text(t, key, fallback) {
      if (typeof t !== 'function') return fallback
      try {
        const value = t(key)
        return typeof value === 'string' && value !== '' ? value : fallback
      } catch (_error) {
        return fallback
      }
    }

    /**
     * Read one localized string with its {text} placeholder filled in.
     * @param {unknown} t - locale translate function from the slot props.
     * @param {string} key - dictionary key.
     * @param {string} value - the reader's chosen text.
     * @param {string} fallback - template used when the dictionary is unavailable.
     * @returns {string} display text.
     */
    function textWith(t, key, value, fallback) {
      const template = text(t, key, fallback)
      return template.split('{text}').join(value)
    }

    /** Whether the reader asked for less motion. */
    function prefersReducedMotion() {
      return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }

    /**
     * Build the composer control for one session.
     * @param {object} sessions - Client session controller (ctx.sessions).
     * @returns {Function} React component for the slot.
     */
    function createContinueButton(sessions) {
      return function ContinueButton(props) {
        const { sessionId, useSession, useAccess, t } = props
        const [phase, setPhase] = React.useState('idle')
        const sendText = useSendText()
        const busyRef = React.useRef(false)
        const mountedRef = React.useRef(true)
        const timersRef = React.useRef([])

        const clearTimers = React.useCallback(() => {
          for (const id of timersRef.current) clearTimeout(id)
          timersRef.current = []
        }, [])
        const later = React.useCallback((run, ms) => {
          const id = setTimeout(() => { if (mountedRef.current) run() }, ms)
          timersRef.current.push(id)
        }, [])

        React.useEffect(() => () => {
          mountedRef.current = false
          clearTimers()
        }, [clearTimers])
        // One component instance spans a session switch: the previous session's
        // in-flight send must not leave the new session's control disabled.
        React.useEffect(() => {
          clearTimers()
          busyRef.current = false
          setPhase('idle')
        }, [sessionId, clearTimers])

        // Every hook runs before the visibility decision: the slot may switch
        // sessions or turn blank under the same component instance.
        const blank = useSession(state => state.blank) === true
        const removed = useSession(state => state.removed) === true
        const subagent = useSession(state => state.subagent) ?? null
        const denied = useAccess('session/prompt') === false

        const send = React.useCallback(async () => {
          if (busyRef.current) return
          busyRef.current = true
          const startedAt = Date.now()
          setPhase('flying')
          // Read at click time so a settings change applies to the next send.
          const payload = getSendText()
          let ok = false
          let submission
          try {
            const binding = sessions.binding(sessionId)
            if (binding === undefined) {
              console.warn('continue-button: session', sessionId, 'is not retained yet; nothing was sent')
              busyRef.current = false
              setPhase('idle')
              return
            }
            const session = binding.session
            if (typeof session.beginSubmission === 'function') {
              // The echo shows the message as pending until the Host accepts it;
              // prompt() retires that echo itself when the send fails.
              submission = session.beginSubmission({ mode: MODE, text: payload, attachments: [] })
            }
            const result = await session.prompt(
              [{ type: 'text', text: payload }],
              MODE,
              undefined,
              submission === undefined ? undefined : submission.requestId,
            )
            ok = !(result && result.ok === false)
          } catch (error) {
            if (submission !== undefined) submission.abandon()
            console.error('continue-button: send failed', error)
          }
          const rest = prefersReducedMotion() ? 0 : Math.max(0, FLY_MS - (Date.now() - startedAt))
          later(() => {
            if (!ok) {
              busyRef.current = false
              setPhase('idle')
              return
            }
            setPhase('done')
            later(() => {
              busyRef.current = false
              setPhase('idle')
            }, HOLD_MS)
          }, rest)
        }, [sessionId, later])

        // A one-shot child session accepts no further message.
        const readOnlyChild = subagent !== null && subagent.address.mode !== 'continuable'
        if (blank || removed || denied || readOnlyChild) return null

        const busy = phase !== 'idle'
        return h('button', {
          type: 'button',
          className: 'dsh-continue-fab',
          'data-phase': phase,
          title: textWith(t, 'button.title', sendText, '发送「{text}」'),
          'aria-label': textWith(t, 'button.aria', sendText, '发送「{text}」给当前会话'),
          'aria-busy': busy ? 'true' : undefined,
          disabled: busy,
          // Keep the caret in the draft, exactly like the composer's own controls.
          onMouseDown: event => { event.preventDefault() },
          onClick: send,
        },
        h('span', { className: 'dsh-continue-fab__plane', 'aria-hidden': true },
          h('svg', {
            viewBox: '0 0 24 24',
            width: 18,
            height: 18,
            'aria-hidden': true,
            focusable: 'false',
          }, h('path', { d: 'M3 11.5 L21.5 3 L14 21 L10.8 13.2 Z', fill: 'currentColor' }))),
        h('span', { className: 'dsh-continue-fab__check', 'aria-hidden': true },
          h('svg', {
            viewBox: '0 0 24 24',
            width: 17,
            height: 17,
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 2.6,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': true,
            focusable: 'false',
          }, h('path', { d: 'M5.5 12.5 L10 17 L18.5 7.5' }))),
        phase === 'flying'
          ? h('span', { className: 'dsh-continue-fab__trails', 'aria-hidden': true },
            h('i', { className: 'dsh-continue-fab__trail' }),
            h('i', { className: 'dsh-continue-fab__trail dsh-continue-fab__trail--b' }))
          : null,
        phase === 'done' ? h('span', { className: 'dsh-continue-fab__ring', 'aria-hidden': true }) : null)
      }
    }

    /**
     * Settings → General row: the text the button sends.
     * @param {object} props - settings slot props (locale only).
     * @returns {object} the preference row.
     */
    function SettingsRow(props) {
      const { t } = props
      const stored = useSendText()
      const [draft, setDraft] = React.useState(stored)
      // The field follows the store, so a second settings window stays in step.
      React.useEffect(() => { setDraft(stored) }, [stored])
      return h('div', { className: 'dsh-continue-row' },
        h('div', { className: 'dsh-continue-row__text' },
          h('div', { className: 'dsh-continue-row__title' }, text(t, 'settings.title', '继续按钮')),
          h('div', { className: 'dsh-continue-row__desc' },
            text(t, 'settings.description', '点击输入框右侧的按钮时发送给助手的内容。留空则使用默认的「继续」。'))),
        h('input', {
          type: 'text',
          className: 'dsh-continue-row__input',
          value: draft,
          maxLength: MAX_TEXT,
          placeholder: text(t, 'settings.placeholder', DEFAULT_TEXT),
          'aria-label': text(t, 'settings.input.aria', '继续按钮发送的内容'),
          onChange: event => {
            const next = event.target.value
            setDraft(next)
            setSendText(next)
          },
          onBlur: () => { setDraft(getSendText()) },
        }))
    }

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'continue-button: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshPlugin = '@local/continue-button'
          style.textContent = CSS
          document.head.append(style)
          return () => { style.remove() }
        }, 'continue-button: styles')
        const Button = createContinueButton(ctx.sessions)
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: 'continue-button',
          order: 100,
          locale: NS,
        }, Button))
        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item',
          id: 'continue-button',
          order: 200,
          locale: NS,
        }, SettingsRow))
      },
    }
  },
})
