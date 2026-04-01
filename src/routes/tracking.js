const express = require('express')
const router = express.Router()
const pool = require('../db/pool')
const fetch = require('node-fetch')
const { requireAuth } = require('../middleware/auth')

router.post('/track', async (req, res) => {
    try{
        const {sessionId, page, referrer} = req.body

        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress

        const response = await fetch(`http://ip-api.com/json/${ip}`)
        const {country, city} = await response.json()

        const result = await pool.query(
            `INSERT INTO visitor_logs (session_id, page, referrer, country, city)
            VALUES ($1, $2, $3, $4, $5)`, [sessionId, page, referrer, country, city]
        )

        return res.status(200).json({success : true})
    } catch (err) {
        return res.status(400).json({error : "something went wrong"})
    }
})

router.get('/admin/visitors', requireAuth, async (req, res) => {
    try{
        const result = await pool.query(
            `SELECT * FROM visitor_logs ORDER BY visited_at DESC LIMIT 50`
        )

        return res.status(200).json({message : result.rows})
    } catch (err) {
        return res.status(400).json({error : "something went wrong"})
    }
})

router.get('/admin/stats', requireAuth, async (req, res) => {
    try{
        const [visits, pages, countries] = await Promise.all([
            pool.query('SELECT COUNT(*) FROM visitor_logs'),
            pool.query('SELECT page, COUNT(*) as visits FROM visitor_logs GROUP BY page ORDER BY visits DESC LIMIT 5'),
            pool.query('SELECT country, COUNT(*) as visits FROM visitor_logs WHERE country IS NOT NULL GROUP BY country ORDER BY visits DESC LIMIT 5')
        ])

        return res.json({
            totalVisits: parseInt(visits.rows[0].count),
            topPages: pages.rows,
            topCountries: countries.rows
        })
    } catch (err) {
        return res.status(400).json({error : "something went wrong"})
    }
})

module.exports = router