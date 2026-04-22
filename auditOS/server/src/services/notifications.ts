import { Response } from 'express'

// In-memory SSE client store — keyed by userId
const clients = new Map<string, Response[]>()

export function addClient(userId: string, res: Response) {
  if (!clients.has(userId)) clients.set(userId, [])
  clients.get(userId)!.push(res)
}

export function removeClient(userId: string, res: Response) {
  const list = clients.get(userId) || []
  clients.set(userId, list.filter(r => r !== res))
}

export function notifyUser(userId: string, event: { type: string; payload: object }) {
  const list = clients.get(userId) || []
  const data = `data: ${JSON.stringify(event)}\n\n`
  list.forEach(res => { try { res.write(data) } catch { removeClient(userId, res) } })
}

// Notify all members of an engagement
export function notifyEngagement(userIds: string[], event: { type: string; payload: object }) {
  userIds.forEach(id => notifyUser(id, event))
}
