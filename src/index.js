require('dotenv').config()
const cors = require('cors')
const express = require('express')

const thingsRouter = require('./routes/policies')
const authRouter = require('./routes/auth')
const chatRouter = require('./routes/chat')
const trackingRouter = require('./routes/tracking')

const app = express()
app.use(express.json())

app.use(cors())
app.use('/api/policies', thingsRouter)
app.use('/api/auth', authRouter)
app.use('/api/chat', chatRouter)
app.use('/api', trackingRouter)

app.get('/health', (req, res) => {
    res.json({ status : 'ok', version : '1.0' })
})

app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`)
})