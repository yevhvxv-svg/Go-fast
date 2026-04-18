import { prisma } from './db'

export type N8nEventType =
  | 'lead_created'
  | 'lead_updated'
  | 'lead_status_changed'
  | 'outreach_sent'
  | 'website_generated'
  | 'deal_closed'
  | 'deal_lost'

export async function triggerN8nWebhooks(
  eventType: N8nEventType,
  payload: Record<string, unknown>
): Promise<void> {
  const webhooks = await prisma.n8nWebhook.findMany({
    where: { eventType, isActive: true },
  })

  const enrichedPayload = {
    event: eventType,
    timestamp: new Date().toISOString(),
    data: payload,
  }

  await Promise.allSettled(
    webhooks.map(async (webhook) => {
      try {
        const res = await fetch(webhook.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enrichedPayload),
          signal: AbortSignal.timeout(10_000),
        })

        await prisma.n8nWebhook.update({
          where: { id: webhook.id },
          data: { lastTriggered: new Date() },
        })

        if (!res.ok) {
          console.error(`N8N webhook ${webhook.name} returned ${res.status}`)
        }
      } catch (err) {
        console.error(`Failed to trigger N8N webhook ${webhook.name}:`, err)
      }
    })
  )
}
