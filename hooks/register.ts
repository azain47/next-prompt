import type { EngineInterface, Register } from 'claude-code'

import { MAX_LENGTH, PROMPT, REPLY_SHAPE } from './prompt'

const RETRY_MS = 500
const MAX_TRIES = 6

type Parsed = { ok: true; suggestion: string | null } | { ok: false }

function parse(reply: string): Parsed {
  const json = reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1)

  try {
    const { suggestion } = JSON.parse(json) as { suggestion?: unknown }

    if (suggestion === null) return { ok: true, suggestion: null }
    if (typeof suggestion !== 'string') return { ok: false }

    const line = suggestion.replace(/\s+/g, ' ').trim()

    return line !== '' && [...line].length <= MAX_LENGTH
      ? { ok: true, suggestion: line }
      : { ok: false }
  } catch {
    return { ok: false }
  }
}

async function suggest($: EngineInterface, signal: AbortSignal, attempt: number) {
  if (signal.aborted) return

  // No `effort` here: on some models (Sonnet 4.6) a level other than the
  // session's misses the prompt cache and saves the whole conversation again.
  const reply = await $.model.fork(
    { prompt: `${PROMPT}\n\n${REPLY_SHAPE}` },
    { signal },
  )

  if (signal.aborted) return

  if (!reply.isAnswered) {
    // The turn is still closing: its transcript is there to fork in a moment.
    if (reply.reason === 'nothing-to-fork' && attempt < MAX_TRIES) {
      $.clock.after(RETRY_MS, () => suggest($, signal, attempt + 1))
    } else {
      $.ui.log(`no suggestion: ${reply.reason}`)
    }

    return
  }

  const parsed = parse(reply.text)

  if (!parsed.ok) {
    $.ui.log('no suggestion: the reply did not have the asked-for shape')
  } else if (parsed.suggestion !== null) {
    await $.prompt.suggest({ text: parsed.suggestion })
  }
}

export const register: Register = on => {
  // The request for the latest turn; a new turn cuts the one before it.
  let current = new AbortController()

  // Claude Code's own guess gives way to this one, before it costs a request.
  on('ui.offer', { kind: 'suggestion' }, () => ({ isShown: false }))

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) current.abort()

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)

    if (e.agentId === undefined && e.reason === 'answer') {
      current.abort()
      current = new AbortController()

      const { signal } = current

      // On a timer, so the request outlives this hook and the turn can end.
      $.clock.after(1, () => suggest($, signal, 1))
    }

    return done
  })
}
