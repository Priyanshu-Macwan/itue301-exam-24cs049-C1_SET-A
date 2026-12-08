import jwt from 'jsonwebtoken'

export default function authGuard(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'A Bearer token is required.' })
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (!payload.id || !payload.role) throw new Error('Invalid token payload')
    req.user = { id: payload.id, role: payload.role }
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'The token is invalid or has expired.' })
  }
}
