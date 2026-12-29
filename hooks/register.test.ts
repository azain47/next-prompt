import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { PROMPT } from './prompt'

const TURN = {
  answer: 'Done.', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer',
} as const
const usage = {
  input_tokens: 0, output_tokens: 0,
  cache_read_input_tokens: 0, cache_creation_input_tokens: 0,
}

/** Stands for the engine: answers each fork from `replies`, records what is shown. */
function engine(on: On, replies: (string | undefined)[]) {
  const clock = mock.clock(on)
  const prompts: string[] = []
  const efforts: unknown[] = []
  const shown: string[] = []

  on('ui.log', () => ({ value: undefined }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('prompt.suggest', (_, e) => { shown.push(e.text); return { isShown: true } })
  on('model.fork', (_, e) => {
    prompts.push(e.prompt)
    efforts.push(e.effort)
    const text = replies.shift()
    return text === undefined
      ? { value: { isAnswered: false, reason: 'nothing-to-fork' } }
      : { value: { isAnswered: true, text, usage } }
  })

  return { clock, prompts, efforts, shown }
}

test('a finished turn shows the suggestion, asked with the exact prompt', async ($, on) => {
  const { clock, prompts, shown } = engine(on, ['{"suggestion": "run the tests"}'])
  await $.turn.complete(TURN)
  await clock.advance(5000)
  expect(shown).toEqual(['run the tests'])
  expect(prompts.length).toBe(1)
  expect(prompts[0]?.startsWith(PROMPT)).toBe(true)
})

test('a transcript that is not ready is asked for again', async ($, on) => {
  const { clock, shown } = engine(on, [undefined, '{"suggestion": "ship it"}'])
  await $.turn.complete(TURN)
  await clock.advance(5000)
  expect(shown).toEqual(['ship it'])
})

for (const [name, reply] of [
  ['null', '{"suggestion": null}'],
  ['prose', 'You could run the tests'],
  ['over 240 characters', JSON.stringify({ suggestion: 'x'.repeat(241) })],
] as const) {
  test(`${name} shows nothing`, async ($, on) => {
    const { clock, shown } = engine(on, [reply])
    await $.turn.complete(TURN)
    await clock.advance(5000)
    expect(shown).toEqual([])
  })
}

test("subagent and interrupted turns ask for nothing", async ($, on) => {
  const { clock, prompts } = engine(on, [])
  await $.turn.complete({ ...TURN, agentId: 'a1' })
  await $.turn.complete({ ...TURN, reason: 'aborted', isAborted: true })
  await clock.advance(5000)
  expect(prompts).toEqual([])
})

test('a new turn cancels the pending suggestion', async ($, on) => {
  const { clock, prompts, shown } = engine(on, ['{"suggestion": "stale"}'])
  await $.turn.complete(TURN)
  await $.turn.start({ text: 'next', turnId: 't2' })
  await clock.advance(5000)
  expect([...prompts, ...shown]).toEqual([])
})

test("the session's effort is kept, so the prompt cache is reused", async ($, on) => {
  const { clock, efforts } = engine(on, ['{"suggestion": "run the tests"}'])
  await $.turn.complete(TURN)
  await clock.advance(5000)
  expect(efforts).toEqual([undefined])
})
