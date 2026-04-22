import { Router, Response } from 'express'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { addClient, removeClient } from '../services/notifications'

const router = Router()
router.use(requireAuth)

router.get('/stream', (req: AuthRequest, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  const userId = req.user!.id
  addClient(userId, res)

  // Heartbeat every 25s to keep connection alive
  const hb = setInterval(() => { try { res.write(': ping\n\n') } catch { clearInterval(hb) } }, 25000)

  req.on('close', () => { clearInterval(hb); removeClient(userId, res) })
})

export default router
