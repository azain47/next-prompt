# next-prompt

A Claude Code mod that suggests your next message. When Claude finishes a turn, the suggestion appears as dim text in the empty prompt box. Press Tab to take it, or type to ignore it. Nothing is sent until you press Enter.

![After Claude answers, a dim suggestion appears in the prompt box. Pressing Tab turns it into normal text.](assets/demo.gif)

It replaces Claude Code's built-in prompt suggestion.

## Install

In a Claude Code terminal session:

```
/plugin install next-prompt --marketplace azain47/next-prompt
```

From a shell:

```
claude plugin install next-prompt --marketplace azain47/next-prompt
```

Tested in the terminal on Claude Code 2.1.358.

## How it works

After each finished turn, the mod asks your session's own model one extra question about the conversation, at the session's own effort level. The request goes through your Claude Code session and reuses its prompt cache. It counts toward your usage, and longer conversations cost more. Interrupted turns and subagent turns are skipped.

There is no suggestion when the conversation is personal, or when a quiz answer would be given away.

## Change the prompt

The prompt is in [`hooks/prompt.ts`](hooks/prompt.ts). Fork the repository, edit it, and install from your fork.

## Update

```
claude plugin update next-prompt@next-prompt
```

Then restart Claude Code.

## Turn it off

```
claude plugin disable next-prompt@next-prompt
```

## Credit

The prompt text is not mine. It is the next-message prompt of OpenAI's Codex app, found through [this post by Brendan Dolan-Gavitt (@moyix)](https://x.com/moyix/status/2137750368012369949). The mod adds one line after it, to set the reply format. This project is not affiliated with OpenAI or Anthropic.

The [MIT license](LICENSE) covers the code of this mod, not the prompt text.
