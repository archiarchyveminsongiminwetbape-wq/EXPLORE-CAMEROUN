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

  try {
    if (req.method === 'GET') {
      const { search, region } = req.query

      let where = {
        is_active: true
      }

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { region: { contains: search, mode: 'insensitive' } }
        ]
      }

      if (region) {
        where.region = region
      }

      const destinations = await prisma.destinations.findMany({
        where,
        orderBy: { listing_count: 'desc' },
        include: {
          listings: {
            where: { is_active: true },
            include: {
              listing_images: true
            },
            take: 3
          },
          _count: {
            select: { listings: true }
          }
        }
      })

      return res.status(200).json(destinations)
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    console.error('Destinations API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}