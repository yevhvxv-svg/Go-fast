const statusConfig: Record<string, { label: string; classes: string }> = {
  new:           { label: 'New',           classes: 'bg-gray-800 text-gray-300' },
  contacted:     { label: 'Contacted',     classes: 'bg-blue-900 text-blue-300' },
  interested:    { label: 'Interested',    classes: 'bg-purple-900 text-purple-300' },
  proposal_sent: { label: 'Proposal Sent', classes: 'bg-yellow-900 text-yellow-300' },
  negotiating:   { label: 'Negotiating',   classes: 'bg-orange-900 text-orange-300' },
  closed_won:    { label: 'Won',           classes: 'bg-green-900 text-green-300' },
  closed_lost:   { label: 'Lost',          classes: 'bg-red-900 text-red-300' },
}

export default function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] ?? { label: status, classes: 'bg-gray-800 text-gray-300' }
  return (
    <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${cfg.classes}`}>
      {cfg.label}
    </span>
  )
}
