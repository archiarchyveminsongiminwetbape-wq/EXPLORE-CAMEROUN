import { prisma } from '@/lib/prisma'

export interface User {
  id: string
  email: string
  phone: string
  password_hash: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  preferred_language: string
  profile_picture?: string
  email_verified_at?: Date
  phone_verified_at?: Date
  created_at: Date
  updated_at: Date
}

export const userService = {
  async createUser(data: {
    email: string
    phone: string
    password_hash: string
    first_name: string
    last_name: string
    role?: string
  }): Promise<User> {
    return await prisma.users.create({
      data: {
        ...data,
        role: data.role || 'TOURIST',
        is_active: true,
        preferred_language: 'FR'
      }
    })
  },

  async getUserById(id: string): Promise<User | null> {
    return await prisma.users.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        phone: true,
        first_name: true,
        last_name: true,
        role: true,
        is_active: true,
        preferred_language: true,
        profile_picture: true,
        email_verified_at: true,
        phone_verified_at: true,
        created_at: true,
        updated_at: true
      }
    })
  },

  async getUserByEmail(email: string): Promise<User | null> {
    return await prisma.users.findUnique({
      where: { email }
    })
  },

  async getUserByPhone(phone: string): Promise<User | null> {
    return await prisma.users.findUnique({
      where: { phone }
    })
  },

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    return await prisma.users.update({
      where: { id },
      data
    })
  },

  async verifyEmail(id: string): Promise<User> {
    return await prisma.users.update({
      where: { id },
      data: {
        email_verified_at: new Date()
      }
    })
  },

  async verifyPhone(id: string): Promise<User> {
    return await prisma.users.update({
      where: { id },
      data: {
        phone_verified_at: new Date()
      }
    })
  },

  async deactivateUser(id: string): Promise<User> {
    return await prisma.users.update({
      where: { id },
      data: {
        is_active: false
      }
    })
  }
}