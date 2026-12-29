/**
 * The suggestion prompt, word for word. Edit this to change what is suggested.
 * It is the Codex app's prompt (OpenAI), found through
 * https://x.com/moyix/status/2137750368012369949 (not covered by LICENSE).
 */
export const PROMPT = `This is an app-generated request for a suggested next user message. The user did not write this message.

Your suggestion will appear in the user's empty message composer. They can accept it, edit it, or ignore it; it will not be sent automatically.

Predict the single message this user is most likely to type next from the visible conversation. Use the whole conversation to understand their current intent and the latest exchange. Choose the action and specific object that best continue that intent, rather than a generally useful follow-up. Express its core naturally in the user's voice, keeping the requirements needed to retain its meaning. Choose the strongest grounded move even if several continuations are possible; uncertainty about exact wording or incidental details is not a reason to return null. Only return null when the conversation involves personal, emotional, or interpersonal matters. Or when the user has asked the model to quiz them and a prediction would reveal an answer.

Set suggestion to exactly one natural user message, one line, at most 240 characters, or null. No alternatives or explanation.`

/**
 * The prompt says "set suggestion", which assumes a structured reply. A fork of
 * the conversation takes no JSON schema, so the shape is asked for in words.
 */
export const REPLY_SHAPE =
  'Reply with only this JSON and no tool calls: {"suggestion": "<the message>"} or {"suggestion": null}'

export const MAX_LENGTH = 240
