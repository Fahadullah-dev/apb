const express = require('express')
const router = express.Router()
const pool = require('../db/pool')

const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

router.post('/register', async (req, res) => {

    try {
        const {email, password, nickname} = req.body

        if (!email || !password || !nickname) {
            return res.status(400).json({error : "Insufficient inputs"})
        }

        const hash = await bcrypt.hash(password, 12)

        const result = await pool.query(
            `INSERT INTO users (email, password_hash, nickname) VALUES ($1, $2, $3) RETURNING *`, [email, hash, nickname]
        )

        const token = jwt.sign(
            {id: result.rows[0].id, email: result.rows[0].email, nickname: result.rows[0].nickname, role: result.rows[0].role},
            process.env.JWT_SECRET,
            {expiresIn: '7d'}
        )

        const {password_hash, ...safeUser } = result.rows[0]

        return res.status(201).json({token: token, user: safeUser})
    } catch (err) {
        res.status(500).json ({error: "Registration Failed"})
    }
})

router.post('/login', async (req, res) => {
    try {
        const {email, password} = req.body

        if (!email || !password) {
            return res.status(400).json({error : "Insufficient inputs"})
        }

        const result = await pool.query(
            `SELECT * FROM users WHERE email = $1`, [email]
        )

        if (result.rows.length > 0) {
            const match = await bcrypt.compare(password, result.rows[0].password_hash)

            if (match === false) {
                return res.status(401).json({error : "Invalid credentials"})
            }

            const token = jwt.sign(
                {id: result.rows[0].id, email: result.rows[0].email, nickname: result.rows[0].nickname, role: result.rows[0].role},
                process.env.JWT_SECRET,
                {expiresIn: '7d'}
            )

            const {password_hash, ...safeUser } = result.rows[0]

            return res.status(200).json({token: token, user: safeUser})

        } else {
            return res.status(401).json({error : "Invalid credentials"})
        }

    } catch (err) {
        res.status(500).json({error : "Login Failed"})
    }
})

router.get('/me', async (req, res) => {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
        return res.status(401).json({error: "No token provided"})
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const result = await pool.query(
        `SELECT id, email, nickname, role, created_at FROM users WHERE id = $1`, [decoded.id]
    )

    return res.status(200).json({message : result.rows[0]})
})


module.exports = router