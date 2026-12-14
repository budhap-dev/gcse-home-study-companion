import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { ANSWER_SLOT, modelLines } from '@study/shared'

/**
 * C# as the task screen prints it (section 17): in the code face, three spaces a level, inside
 * the same panel as code in lessons. A model answer shows the mark letters its lines earn at the
 * end of each line, as AQA's mark schemes print "(Part D)" beside theirs.
 */
export function CodeView({ code, marked = false, label }: { code: string; marked?: boolean; label: string }) {
  const lines = marked ? modelLines(code) : code.replace(/\s+$/, '').split('\n').map((c) => ({ code: c, letters: [] as string[] }))
  return (
    <div className="rich-text">
      <pre aria-label={label} className="code-view">
        <code>
          {lines.map((l, i) => (
            <span key={i} className="flex w-max min-w-full items-start justify-between gap-3">
              <span className="whitespace-pre">{l.code.includes(ANSWER_SLOT) ? l.code.replace(ANSWER_SLOT, '') : l.code || ' '}{l.code.includes(ANSWER_SLOT) && <em className="not-italic text-ink-2">… your code goes here …</em>}</span>
              {l.letters.length > 0 && (
                <span className="flex shrink-0 gap-1 font-sans" aria-label={`earns mark${l.letters.length > 1 ? 's' : ''} ${l.letters.join(' and ')}`}>
                  {l.letters.map((x) => <span key={x} className="mark-letter">{x}</span>)}
                </span>
              )}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}

const INDENT = '   '

/**
 * The answer box: a code area with the exam's vertical indentation guides every three
 * characters. Tab indents by three spaces and Enter keeps the line's indentation, as an editor
 * does; Esc then Tab leaves the box, so the keyboard is never trapped in it. Spelling, capitals
 * and corrections are off, since a phone would otherwise "correct" `int` to "Int". It never
 * takes the focus by itself: opening a task must not raise the phone keyboard.
 */
export function AnswerBox({ value, onChange, disabled = false, pseudo = false }: { value: string; onChange: (v: string) => void; disabled?: boolean; pseudo?: boolean }) {
  const released = useRef(false)
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const box = e.currentTarget
    if (e.key === 'Escape') { released.current = true; return }
    if (e.key === 'Tab' && !e.shiftKey && !released.current) {
      e.preventDefault()
      insert(box, INDENT)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      const start = box.selectionStart
      const lineStart = box.value.lastIndexOf('\n', start - 1) + 1
      const lead = /^ */.exec(box.value.slice(lineStart, start))![0]
      const opens = /\{\s*$/.test(box.value.slice(lineStart, start))
      e.preventDefault()
      insert(box, '\n' + lead + (opens ? INDENT : ''))
      return
    }
    released.current = false
  }
  /**
   * Types `text` at the caret. The browser's own insertion moves the caret at once and keeps
   * Ctrl+Z working; setting the value and moving the caret a frame later lost the race with
   * fast typing, which landed the next letters in the wrong place.
   */
  function insert(box: HTMLTextAreaElement, text: string) {
    if (document.execCommand?.('insertText', false, text)) return
    const { selectionStart: a, selectionEnd: b } = box
    flushSync(() => onChange(box.value.slice(0, a) + text + box.value.slice(b)))
    box.selectionStart = box.selectionEnd = a + text.length
  }
  return (
    <textarea
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      rows={Math.max(10, value.split('\n').length + 2)}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      wrap="off"
      aria-label={pseudo ? 'Your pseudo-code' : 'Your C# program'}
      aria-describedby="answer-keys"
      placeholder={pseudo ? 'Write your pseudo-code here, or on paper.' : 'Write your C# here, or on paper.'}
      className="code-answer w-full rounded-xl border border-rule p-3 focus:border-[color:var(--subject)] disabled:opacity-80"
    />
  )
}
