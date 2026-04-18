import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export interface BusinessInfo {
  businessName: string
  category: string
  address: string
  city: string
  state: string
  phone?: string
  email?: string
  rating?: number
  reviewCount?: number
}

export async function generateWebsite(business: BusinessInfo): Promise<string> {
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `Create a complete, modern, single-page HTML website for the following local business.
The website should be professional, mobile-responsive, and ready to publish.
Use inline CSS (no external dependencies) and include sections: Hero, Services, About, Contact.
Use a color scheme appropriate for the business type.

Business Details:
- Name: ${business.businessName}
- Type: ${business.category}
- Address: ${business.address}, ${business.city}, ${business.state}
- Phone: ${business.phone || 'Contact us'}
- Email: ${business.email || ''}
- Google Rating: ${business.rating || ''} (${business.reviewCount || ''} reviews)

Return ONLY the complete HTML document, nothing else. Start with <!DOCTYPE html>.`,
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type')
  return content.text
}

export async function generateOutreach(
  business: BusinessInfo,
  channel: 'email' | 'sms' | 'call_script'
): Promise<{ subject?: string; content: string }> {
  const channelInstructions = {
    email: 'Write a concise, personalized cold email (under 150 words). Include a subject line prefixed with "Subject: ". Be conversational, not salesy. Focus on their specific business needs.',
    sms: 'Write a short SMS message (under 160 characters) that feels personal and starts a conversation. Do not include subject line.',
    call_script: 'Write a 30-second phone script for a cold call. Include an opening hook, value proposition, and a simple question to continue the conversation.',
  }

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `You are an expert at helping web developers close deals with local businesses.

Business: ${business.businessName}
Type: ${business.category}
Location: ${business.city}, ${business.state}
Rating: ${business.rating || 'N/A'} stars (${business.reviewCount || '0'} reviews)
Has website: No

${channelInstructions[channel]}

Key selling points to naturally weave in:
- They have great reviews but no website (customers can't find them online)
- A website helps them get found on Google
- Quick to set up, affordable monthly plan
- You'll handle everything

Write the ${channel} now:`,
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type')
  const text = content.text

  if (channel === 'email') {
    const lines = text.split('\n')
    const subjectLine = lines.find((l) => l.startsWith('Subject:'))
    const subject = subjectLine?.replace('Subject:', '').trim()
    const body = lines.filter((l) => !l.startsWith('Subject:')).join('\n').trim()
    return { subject, content: body }
  }

  return { content: text }
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function dealCoachChat(
  messages: ChatMessage[],
  business: BusinessInfo,
  dealStage: string
): Promise<string> {
  const systemPrompt = `You are an expert sales coach specializing in helping web developers sell websites to local businesses.

Current lead context:
- Business: ${business.businessName} (${business.category})
- Location: ${business.city}, ${business.state}
- Rating: ${business.rating || 'N/A'} stars, ${business.reviewCount || '0'} reviews
- Deal stage: ${dealStage}
- Has website: No

Your role: Help the user close this deal. Answer questions, handle objections, suggest talking points, draft messages, and provide tactical sales advice. Be direct, practical, and concise.

Common objections to help with:
- "We don't need a website" → point to competitors with sites, missed Google traffic
- "Too expensive" → ROI from even one new customer/month covers cost
- "We're too busy" → you handle everything, they just approve it
- "We'll do it later" → every month without a site = lost customers`

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: systemPrompt,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  })

  const content = response.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type')
  return content.text
}
