
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}))

app.use(express.json())

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to VENTRA API',
    status: 'Server is running',
  })
})

app.listen(PORT, () => {
  console.log(`VENTRA server running at http://localhost:${PORT}`)
})
