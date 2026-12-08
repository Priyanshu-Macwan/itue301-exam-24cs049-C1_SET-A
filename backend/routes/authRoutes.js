import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Customer from '../models/Customer.js'

const router = Router()

function publicCustomer(customer) {
  return {
    id: String(customer._id),
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  }
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {}
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' })
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' })
    }
    const customer = await Customer.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      phone,
      role: 'customer',
    })
    return res.status(201).json({ success: true, message: 'Account created.', customer: publicCustomer(customer) })
  } catch (error) {
    next(error)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {}
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Email and password are required.' })
    }
    const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password')
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect.' })
    }
    const token = jwt.sign(
      { id: String(customer._id), role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    )
    return res.status(200).json({ success: true, customer: publicCustomer(customer), token })
  } catch (error) {
    next(error)
  }
})

export default router
