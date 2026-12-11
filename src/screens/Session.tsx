import { useEffect, useRef, useState } from 'react'
import { isDemoMode } from '../demo/demo'
import { useSettings } from '../settings/SettingsContext'
import { describeStreamError } from '../session/relay'
import { formatClock, type ReactionKind } from '../session/types'
import { useSessionEngine, type PendingSession } from '../session/useSessionEngine'

export default function Session({
  onFinish,
  onSwitchToDemo,
}: {
  onFinish: (p: PendingSession) => void
  onSwitchToDemo: () => void
}) {
  const { settings, update } = useSettings()
  const demo = isDemoMode(settings)
  const engine = useSessionEngine(demo, settings, onFinish)
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [engine.segments])

  const sendReply = () => {
    const text = replyText.trim()
    if (!text) return
    engine.react('reply', text)
    setReplyText('')
    setReplyOpen(false)
  }

  const reactionButton = (
    kind: ReactionKind,
    emoji: string,
    label: string,
    onClick?: () => void,
  ) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick ?? (() => engine.react(kind))}
      className="flex-1 rounded-2xl bg-white/70 py-3 text-2xl shadow active:scale-95"
    >
      {emoji}
    </button>
  )

  return (
    <section className="flex h-[calc(100vh-5rem)] flex-col">
      <header className="flex items-center justify-between gap-3 p-4">
        <h1 className="text-xl font-black">Session</h1>
        <p
          aria-label="Temps restant"
          className="rounded-full bg-ink px-4 py-2 text-xl font-black tabular-nums text-signature"
        >
          {formatClock(engine.timeLeft)}
        </p>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="flex flex-col gap-3">
          {engine.segments.map((s, i) => (
            <p key={i} className="whitespace-pre-wrap rounded-xl bg-white/60 p-4 text-lg shadow">
              {s}
            </p>
          ))}
        </div>
        {engine.error && (
          <div className="mt-4 rounded-xl border-2 border-red-400 bg-red-50 p-4" role="alert">
            <p className="font-bold text-red-700">{describeStreamError(engine.error)}</p>
            <button
              type="button"
              onClick={() => {
                update({ demoMode: true })
                onSwitchToDemo()
              }}
              className="mt-2 rounded-xl bg-ink px-4 py-2 text-sm font-bold text-signature active:scale-95"
            >
              Basculer la session en mode démo
            </button>
          </div>
        )}
      </div>

      <footer className="flex flex-col gap-2 p-4">
        {replyOpen && (
          <div className="flex gap-2">
            <input
              aria-label="Ta réponse en quelques mots"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendReply()
              }}
              placeholder="Quelques mots…"
              className="flex-1 rounded-xl border-2 border-ink/20 bg-white/70 p-3"
            />
            <button
              type="button"
              onClick={sendReply}
              className="rounded-xl bg-ink px-4 py-2 font-bold text-signature active:scale-95"
            >
              Envoyer
            </button>
          </div>
        )}
        <div className="flex gap-2">
          {reactionButton('continue', '😂', 'Continue cette veine')}
          {reactionButton('change', '😐', 'Change de veine')}
          {reactionButton('reply', '✍️', 'Répondre en quelques mots', () => setReplyOpen((v) => !v))}
        </div>
        <button
          type="button"
          onClick={engine.stop}
          className="self-center text-sm font-semibold text-ink/50 underline active:scale-95"
        >
          j’arrête
        </button>
      </footer>
    </section>
  )
}
