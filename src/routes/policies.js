const express = require('express')
const router = express.Router()
const pool = require('../db/pool')
const { requireAuth } = require('../middleware/auth')

router.get('/', async (req, res) => {
    try{

        const conditions = []
        const params = []
        let paramIndex = 1

        if (req.query.region) {
            conditions.push(`region = $${paramIndex}`)
            params.push(req.query.region)
            paramIndex++
        }

        if (req.query.status) {
            conditions.push(`status = $${paramIndex}`)
            params.push(req.query.status)
            paramIndex++
        }

        if (req.query.risk_level) {
            conditions.push(`risk_level = $${paramIndex}`)
            params.push(req.query.risk_level)
            paramIndex++
        }

        const whereClause = conditions.length > 0
            ? 'WHERE ' + conditions.join(' AND ')
            : ''

        const result = await pool.query(
            `SELECT * FROM policies ${whereClause} ORDER BY enacted_date DESC NULLS LAST`,
            params
        )
        res.json({policies : result.rows, total : result.rows.length})
    } catch (err) {
        console.error(err)
        res.status(500).json({error : 'Database error'})
    }
})

router.get('/:slug', async(req, res) => {
    try {
        const result = await pool.query (
            `SELECT NAME, SLUG, REGION, POLICY_TYPE, RISK_LEVEL, SCOPE, KEY_OBLIGATIONS, PENALTIES, OFFICIAL_URL FROM policies WHERE slug = $1 ORDER BY enacted_date DESC NULLS LAST`, [req.params.slug]
        )
        if(result.rows.length > 0){
            res.json({policies : result.rows[0]})
        } else {
            return res.status(404).json({ error: 'Policy not found' })
        }

    } catch (err) {
        console.error(err)
        console.log(req.params.slug)
        res.status(404).json({error : 'Not Found'})
    }
})

router.post('/', requireAuth, async(req, res) => {
    try {
        const { name, short_name, slug, jurisdiction, region, policy_type, summary } = req.body
        if (name && short_name && slug && jurisdiction && region && policy_type && summary){
            const result = await pool.query (
                `INSERT INTO policies (name, short_name, slug, jurisdiction, region, policy_type, summary)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *`, [name, short_name, slug, jurisdiction, region, policy_type, summary]
            )
            res.status(201).json(result.rows[0])
        } else {
            res.status(400).json({error : 'Request Denied'})
        }
    } catch (err) {
        res.status(400).json({error: 'Insufficient inputs'})
    }
})

router.put('/:id', requireAuth, async(req, res) => {
    try {
        const updates = []
        const params = []
        let paramIndex = 1

        const { name, short_name, slug, jurisdiction, region, policy_type, summary } = req.body

        if (name !== undefined) {
            updates.push(`name = $${paramIndex}`)
            params.push(name)
            paramIndex++
        }

        if (short_name !== undefined) {
            updates.push(`short_name = $${paramIndex}`)
            params.push(short_name)
            paramIndex++
        }
        if (slug !== undefined) {
            updates.push(`slug = $${paramIndex}`)
            params.push(slug)
            paramIndex++
        }
        if (jurisdiction !== undefined) {
            updates.push(`jurisdiction = $${paramIndex}`)
            params.push(jurisdiction)
            paramIndex++
        }
        if (region !== undefined) {
            updates.push(`region = $${paramIndex}`)
            params.push(region)
            paramIndex++
        }
        if (policy_type !== undefined) {
            updates.push(`policy_type = $${paramIndex}`)
            params.push(policy_type)
            paramIndex++
        }
        if (summary !== undefined) {
            updates.push(`summary = $${paramIndex}`)
            params.push(summary)
            paramIndex++
        }

        params.push(req.params.id)

        if (updates.length > 0) {

            const result = await pool.query (
                `UPDATE policies SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
                params
            )

            if (result.rows.length > 0) {
                res.status(200).json(result.rows[0])
            } else {
                res.status(404).json({error : 'policy not found'})
            }
        } else {
            res.status(400).json({error: 'empty update'})
        }

    } catch (err) {
        res.status(400).json({error: 'Insufficient inputs'})
    }
})

router.delete('/:id', requireAuth, async(req, res) => {
    try{
        const result = await pool.query (
            `DELETE FROM policies where id = $1 RETURNING *`, [req.params.id]
        )

        if (result.rows.length > 0) {
            res.status(200).json(result.rows[0])
        } else {
            res.status(404).json({error : 'id not found'})
        }
    } catch (err) {
        res.status(400).json({error: "id not provided"})
    }
})

module.exports = router