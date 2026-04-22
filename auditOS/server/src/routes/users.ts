import { Router, Response } from 'express'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

router.get('/', async (_req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: 'asc' },
  })
  res.json(users)
})

export default router
