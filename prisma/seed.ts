import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const leads = [
    {
      businessName: "Mike's Auto Repair",
      address: '123 Main St',
      city: 'Dallas',
      state: 'TX',
      phone: '(214) 555-0101',
      category: 'Auto Repair',
      hasWebsite: false,
      rating: 4.7,
      reviewCount: 89,
      status: 'new',
    },
    {
      businessName: "Sunrise Plumbing Co.",
      address: '456 Oak Ave',
      city: 'Dallas',
      state: 'TX',
      phone: '(214) 555-0102',
      category: 'Plumbing',
      hasWebsite: false,
      rating: 4.5,
      reviewCount: 134,
      status: 'contacted',
    },
    {
      businessName: "Green Thumb Landscaping",
      address: '789 Elm Blvd',
      city: 'Austin',
      state: 'TX',
      phone: '(512) 555-0201',
      category: 'Landscaping',
      hasWebsite: false,
      rating: 4.9,
      reviewCount: 52,
      status: 'interested',
    },
    {
      businessName: "City Lights Photography",
      address: '321 Studio Dr',
      city: 'Houston',
      state: 'TX',
      phone: '(713) 555-0301',
      category: 'Photography',
      hasWebsite: false,
      rating: 4.8,
      reviewCount: 203,
      status: 'proposal_sent',
    },
    {
      businessName: "Bella's Italian Kitchen",
      address: '654 Pasta Lane',
      city: 'San Antonio',
      state: 'TX',
      phone: '(210) 555-0401',
      category: 'Restaurant',
      hasWebsite: false,
      rating: 4.6,
      reviewCount: 317,
      status: 'new',
    },
    {
      businessName: "Peak Performance Gym",
      address: '987 Fitness Way',
      city: 'Dallas',
      state: 'TX',
      phone: '(214) 555-0501',
      category: 'Gym',
      hasWebsite: false,
      rating: 4.4,
      reviewCount: 78,
      status: 'negotiating',
    },
    {
      businessName: "Coastal HVAC Solutions",
      address: '159 Cool Breeze Rd',
      city: 'Houston',
      state: 'TX',
      phone: '(713) 555-0601',
      category: 'HVAC',
      hasWebsite: false,
      rating: 4.7,
      reviewCount: 94,
      status: 'closed_won',
    },
    {
      businessName: "River Oaks Dental",
      address: '753 Smile St',
      city: 'Houston',
      state: 'TX',
      phone: '(713) 555-0701',
      email: 'info@riveroaksdental.com',
      category: 'Dentist',
      hasWebsite: false,
      rating: 4.9,
      reviewCount: 421,
      status: 'new',
    },
  ]

  for (const lead of leads) {
    await prisma.lead.upsert({
      where: { googlePlaceId: `mock-${lead.businessName.replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        ...lead,
        googlePlaceId: `mock-${lead.businessName.replace(/\s+/g, '-').toLowerCase()}`,
      },
    })
  }

  const campaignCount = await prisma.campaign.count()
  if (campaignCount === 0) {
    await prisma.campaign.createMany({
      data: [
        {
          name: 'Q2 Dallas Outreach',
          description: 'Cold email campaign for Dallas businesses without websites',
          status: 'active',
          targetCount: 150,
          sentCount: 87,
          replyCount: 14,
        },
        {
          name: 'Restaurant Push',
          description: 'Targeting restaurants in TX metro areas',
          status: 'draft',
          targetCount: 80,
          sentCount: 0,
          replyCount: 0,
        },
      ],
    })
  }

  const activityCount = await prisma.activity.count()
  if (activityCount === 0) {
    await prisma.activity.createMany({
      data: [
        { type: 'lead_found', title: 'New lead found', detail: "Mike's Auto Repair — Dallas, TX" },
        { type: 'website_generated', title: 'Website generated', detail: 'Coastal HVAC Solutions' },
        { type: 'outreach_sent', title: 'Outreach sent', detail: 'Email to Sunrise Plumbing Co.' },
        { type: 'deal_closed', title: 'Deal closed!', detail: 'Coastal HVAC Solutions — $1,200/yr' },
        { type: 'reply_received', title: 'Reply received', detail: 'Green Thumb Landscaping is interested' },
      ],
    })
  }

  console.log('Seed complete.')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
