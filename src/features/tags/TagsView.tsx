import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { TagIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Dialog, EmptyState, Input } from '@/components/ui'
import type { Tag } from '@/types/database'
import { useTags } from './TagsProvider'
import { MAX_TAG_LENGTH, normalizeTagName } from './tagUtils'

function RenameForm({
  formId,
  tag,
  existing,
  onSubmit,
}: {
  formId: string
  tag: Tag
  existing: Tag[]
  onSubmit: (name: string) => void
}) {
  const [name, setName] = useState(tag.name)
  const [error, setError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const clean = normalizeTagName(name)
    if (!clean) {
      setError('Give the tag a name.')
      return
    }
    if (existing.some((other) => other.id !== tag.id && other.name.toLowerCase() === clean.toLowerCase())) {
      setError('You already have a tag with that name.')
      return
    }
    onSubmit(clean)
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate>
      <Input
        label="Name"
        value={name}
        maxLength={MAX_TAG_LENGTH}
        error={error}
        onChange={(event) => {
          setName(event.target.value)
          if (error) setError(undefined)
        }}
      />
    </form>
  )
}

export function TagsView() {
  const { tags, taskCountByTag, renameTag, deleteTag } = useTags()
  const [renaming, setRenaming] = useState<Tag | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const formId = useId()

  return (
    <>
      <PageHeader
        title="Tags"
        subtitle={tags.length === 0 ? 'No tags yet' : `${tags.length} ${tags.length === 1 ? 'tag' : 'tags'}`}
      />

      {tags.length === 0 ? (
        <EmptyState
          icon={<TagIcon className="size-6" />}
          title="No tags yet"
          description="Add tags when you create or edit a task. They help you group tasks across projects."
        />
      ) : (
        <ul className="card-gradient overflow-hidden rounded-card border border-line shadow-card">
          {tags.map((tag) => {
            const count = taskCountByTag.get(tag.id) ?? 0
            const confirming = confirmingId === tag.id
            return (
              <li key={tag.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-b-0">
                <Link
                  to={`/search?tag=${tag.id}&status=all`}
                  className="min-w-0 flex-1 truncate font-medium hover:underline"
                >
                  #{tag.name}
                </Link>
                <span className="text-[13px] tabular-nums text-ink-muted">
                  {count} {count === 1 ? 'task' : 'tasks'}
                </span>
                {confirming ? (
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setConfirmingId(null)}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        deleteTag(tag.id)
                        setConfirmingId(null)
                      }}
                    >
                      Yes, delete
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setRenaming(tag)}>
                      Rename
                    </Button>
                    <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirmingId(tag.id)}>
                      Delete
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title="Rename tag"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button type="submit" form={formId}>
              Save
            </Button>
          </>
        }
      >
        {renaming && (
          <RenameForm
            formId={formId}
            tag={renaming}
            existing={tags}
            onSubmit={(name) => {
              renameTag(renaming.id, name)
              setRenaming(null)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
