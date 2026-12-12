/**
 * The prose in a C# programming file, for tests that render the pack's text (section 17). C#
 * is shown by CodeView or in a ```csharp block, never as Markdown of its own: a `*` in
 * `n * i`, a `$` in `$"{name}"` or a hint skeleton's `___` line would all read as Markdown.
 * So its code fields are dropped, and of the hints only the first, which is text, is kept.
 */
const CODE_FIELDS = new Set(['model', 'given', 'support', 'code', 'input', 'output', 'call', 'returns', 'values', 'setup', 'after', 'wrongFills'])

export function programmingProse(data: unknown): unknown {
  return JSON.parse(JSON.stringify(data, (key, v) =>
    CODE_FIELDS.has(key) && (typeof v !== 'object' || Array.isArray(v)) ? undefined
      : key === 'hints' ? [v[0]]
        : v))
}
