import { Link } from 'react-router'
import { EmptyState } from '@/components/ui'

export function NotFoundView() {
  return (
    <EmptyState
      title="This page doesn't exist"
      description="The link may be old, or the address mistyped."
      action={
        <Link to="/inbox" className="text-sm font-medium text-accent hover:underline">
          Go to your inbox
        </Link>
      }
    />
  )
}
