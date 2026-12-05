const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

module.exports = async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  const { id } = req.query

  try {
    if (req.method === 'GET') {
      const listing = await prisma.listings.findUnique({
        where: { id },
        include: {
          listing_images: true,
          destination: true,
          partner_profiles: {
            include: {
              users: {
                select: {
                  first_name: true,
                  last_name: true,
                  email: true,
                  phone: true
                }
              }
            }
          },
          availability_calendar: {
            where: {
              date: {
                gte: new Date()
              }
            },
            orderBy: { date: 'asc' },
            take: 90
          },
          reviews: {
            where: { is_public: true },
            include: {
              users: {
                select: {
                  first_name: true,
                  last_name: true,
                  profile_picture: true
                }
              }
            },
            orderBy: { created_at: 'desc' }
          }
        }
      })

      if (!listing) {
        return res.status(404).json({ error: 'Listing not found' })
      }

      return res.status(200).json(listing)
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    console.error('Listing API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}