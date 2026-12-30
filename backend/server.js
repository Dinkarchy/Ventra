const authRoutes = require('./routes/authRoutes')
const eventRoutes = require('./routes/eventRoutes')
const registrationRoutes = require('./routes/registrationRoutes')
const express = require('express')
const cors = require('cors')
const session = require('express-session')

const env = require('./config/env')
const db = require('./database/connection')
const SQLiteSessionStore = require('./services/sqliteSessionStore')

const app = express()

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1)
}

app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
}))

app.use(express.json({ limit: '10kb' }))

app.use(session({
  name: 'ventra.sid',
  secret: env.SESSION_SECRET,

  store: new SQLiteSessionStore(),

  resave: false,
  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24,
  },
}))
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/registrations', registrationRoutes)

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to VENTRA API',
    status: 'Server is running',
  })
})

app.get('/api/health', (req, res) => {
  try {
    db.prepare('SELECT 1').get()

    res.json({
      status: 'healthy',
      database: 'connected',
      message: 'VENTRA API is working correctly',
    })
  } catch (error) {
    console.error('Health check failed:', error.message)

    res.status(500).json({
      status: 'unhealthy',
      database: 'disconnected',
    })
  }
})

app.listen(env.PORT, () => {
  console.log(`VENTRA server running at http://localhost:${env.PORT}`)
})
