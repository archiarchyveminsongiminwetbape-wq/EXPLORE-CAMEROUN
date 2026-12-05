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
      const { destination_id, type, min_price, max_price, search } = req.query

      let where = {
        is_active: true
      }

      if (destination_id) {
        where.destination_id = destination_id
      }

      if (type) {
        where.type = type
      }

      if (min_price || max_price) {
        where.price_per_unit = {}
        if (min_price) where.price_per_unit.gte = parseFloat(min_price)
        if (max_price) where.price_per_unit.lte = parseFloat(max_price)
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ]
      }

      const listings = await prisma.listings.findMany({
        where,
        include: {
          listing_images: true,
          destination: true,
          reviews: {
            where: { is_public: true }
          }
        },
        orderBy: { rating_avg: 'desc' }
      })

      return res.status(200).json(listings)
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    console.error('Listings API error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}