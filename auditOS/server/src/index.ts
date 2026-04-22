import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import compression from 'compression'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'

import authRoutes from './routes/auth'
import engagementRoutes from './routes/engagements'
import controlRoutes from './routes/controls'
import evidenceRoutes from './routes/evidence'
import flagRoutes from './routes/flags'
import approvalRoutes from './routes/approvals'
import insightRoutes from './routes/insights'
import reportRoutes from './routes/report'
import userRoutes from './routes/users'
import notificationRoutes from './routes/notifications'
import clientRoutes from './routes/client'
import riskRoutes from './routes/risk'
import policiesRoutes from './routes/policies'
import ncrRoutes from './routes/ncr'
import techstackRoutes from './routes/techstack'
import phaseRoutes from './routes/phase'
import copilotRoutes from './routes/copilot'

const app = express()
const PORT = process.env.PORT || 4000

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  // Hide server fingerprint
  hidePoweredBy: true,
}))

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}))

app.use(compression())
app.use(cookieParser())
app.use(express.json({ limit: '25mb' }))
app.use(morgan('dev'))

// Rate limiting for auth endpoints
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many attempts' } })

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/engagements', engagementRoutes)
app.use('/api/controls', controlRoutes)
app.use('/api/evidence', evidenceRoutes)
app.use('/api/flags', flagRoutes)
app.use('/api/approvals', approvalRoutes)
app.use('/api/insights', insightRoutes)
app.use('/api/report', reportRoutes)
app.use('/api/users', userRoutes)

app.use('/api/notifications', notificationRoutes)
app.use('/api/client', clientRoutes)
app.use('/api/risk', riskRoutes)
app.use('/api/policies', policiesRoutes)
app.use('/api/ncr', ncrRoutes)
app.use('/api/techstack', techstackRoutes)
app.use('/api/phase', phaseRoutes)
app.use('/api/copilot', copilotRoutes)
app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: Date.now() }))

// Generic error handler — never leak stack traces to client
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'An unexpected error occurred' })
})

app.listen(PORT, () => console.log(`AuditOS API running on :${PORT}`))
