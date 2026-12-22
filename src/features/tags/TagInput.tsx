import { useId, useState, type KeyboardEvent } from 'react'
import { CloseIcon } from '@/components/icons'
import { normalizeTagName, normalizeTagNames } from './tagUtils'

type TagInputProps = {
  /** The tags currently on the task. */
  value: string[]
  onChange: (names: string[]) => void
  /** Names of the user's existing tags, offered as one-click suggestions. */
  suggestions: string[]
}

/**
 * Type a tag and press Enter or comma to add it. Backspace on an empty box removes the last one.
 * Anything still typed when the box loses focus is added too, so it is never lost on Save.
 */
export function TagInput({ value, onChange, suggestions }: TagInputProps) {
  const id = useId()
  const [text, setText] = useState('')

  function add(names: string[]) {
    const next = normalizeTagNames([...value, ...names])
    if (next.length !== value.length) onChange(next)
  }

  function commit() {
    if (text.trim()) add([text])
    setText('')
  }

  function handleChange(next: string) {
    if (next.includes(',')) {
      const parts = next.split(',')
      add(parts.slice(0, -1))
      setText(parts[parts.length - 1])
    } else {
      setText(next)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && text.trim()) {
      event.preventDefault() // Adds the tag instead of submitting the whole form.
      commit()
    } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const query = normalizeTagName(text).toLowerCase()
  const chosen = new Set(value.map((name) => name.toLowerCase()))
  const shown = suggestions
    .filter((name) => !chosen.has(name.toLowerCase()) && name.toLowerCase().includes(query))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        Tags
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-control border border-line bg-surface/55 px-2 py-1.5 transition-colors duration-150 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
        {value.map((name) => (
          <span key={name} className="inline-flex items-center gap-0.5 rounded-full bg-sunken py-0.5 pl-2.5 pr-1 text-[13px]">
            #{name}
            <button
              type="button"
              aria-label={`Remove tag ${name}`}
              onClick={() => onChange(value.filter((existing) => existing !== name))}
              className="grid size-5 place-items-center rounded-full text-ink-faint hover:bg-line hover:text-ink"
            >
              <CloseIcon className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          maxLength={60}
          placeholder={value.length === 0 ? 'Add a tag…' : ''}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>

      {shown.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {shown.map((name) => (
            <button
              key={name}
              type="button"
              // Keep focus in the text box so clicking a suggestion does not trigger a blur first.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                add([name])
                setText('')
              }}
              className="rounded-full border border-line px-2.5 py-0.5 text-[13px] text-ink-muted transition-colors hover:bg-sunken hover:text-ink"
            >
              #{name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
