'use client'

import { useState } from 'react'
import { Sparkles, X, ChevronDown, ChevronUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface WorkspaceAIHealthProps {
  eventId: string
  healthScore: number | null
  totalTasks: number
  doneTasks: number
  shortlistedVendors: number
  budgetAllocated: boolean
}

export function WorkspaceAIHealth({
  eventId,
  healthScore,
  totalTasks,
  doneTasks,
  shortlistedVendors,
  budgetAllocated,
}: WorkspaceAIHealthProps) {
  const [dismissed, setDismissed] = useState(false)
  const [expanded, setExpanded] = useState(false)

  if (dismissed) return null

  // Calculate basic health without AI if no score
  const basicScore = healthScore ?? Math.round(
    (shortlistedVendors > 0 ? 30 : 0) +
    (budgetAllocated ? 25 : 0) +
    (totalTasks > 0 ? 20 : 0) +
    (totalTasks > 0 ? (doneTasks / totalTasks) * 25 : 0)
  )

  const scoreColor = basicScore >= 80 ? 'text-emerald-600'
    : basicScore >= 50 ? 'text-amber-600'
    : 'text-red-600'

  const scoreBg = basicScore >= 80 ? 'bg-emerald-50 dark:bg-emerald-950/20'
    : basicScore >= 50 ? 'bg-amber-50 dark:bg-amber-950/20'
    : 'bg-red-50 dark:bg-red-950/20'

  const suggestions = [
    !shortlistedVendors && 'Browse and shortlist vendors for your event',
    !budgetAllocated && 'Set up your event budget to track spending',
    !totalTasks && 'Create a planning checklist for your event',
  ].filter(Boolean) as string[]

  return (
    <Card className={`border-0 ${scoreBg}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Event Health</span>
              <Badge variant="brand" className="text-xs px-1.5">AI</Badge>
            </div>
            <div className={`text-2xl font-bold ${scoreColor}`}>{basicScore}%</div>
            <div className="h-2 w-24 bg-black/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${basicScore}%`,
                  background: basicScore >= 80
                    ? 'hsl(160.1 84.1% 39.4%)'
                    : basicScore >= 50
                    ? 'hsl(43.3 96.4% 56.3%)'
                    : 'hsl(0 84.2% 60.2%)',
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1">
            {suggestions.length > 0 && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setExpanded((v) => !v)}
                className="h-7 w-7"
              >
                {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setDismissed(true)}
              className="h-7 w-7 text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {expanded && suggestions.length > 0 && (
          <div className="mt-3 pt-3 border-t border-black/10 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Suggested next steps:</p>
            {suggestions.map((s) => (
              <div key={s} className="flex items-center gap-2 text-xs text-foreground/80">
                <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                {s}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
