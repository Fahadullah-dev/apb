const express = require('express')
const router = express.Router()
const pool = require('../db/pool')
const fetch = require('node-fetch')

router.post('/', async (req, res) => {
    try{
        const {message, sessionId} = req.body
        if (!message || !sessionId){
            return res.status(400).json("Insufficient inputs")
        }

        const results = await pool.query(
            `SELECT role, content FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC LIMIT 20`, [sessionId]
        )

        const policies = await pool.query(
            `SELECT name, short_name, jurisdiction, summary, key_obligations, penalties, status FROM policies`
        )

        const policyContext = policies.rows.map(p => 
            `- ${p.name} (${p.jurisdiction}): ${p.summary} Obligations: ${p.key_obligations} Penalties: ${p.penalties} Status: ${p.status}`
        ).join('\n')

        const sys_prompt = `You are an expert AI policy advisor. You help users understand AI Laws and regulations worldwide. Answer questons clearly, cite specific laws by name, and indicate if a law is proposed vs active
                            You have access to the following AI policies:
                            
                            ${policyContext}
                            
                            If asked about something outside these policies, say so honestly.`

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type' : 'application/json',
                'Authorization' : `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                temperature: 0.3,
                max_tokens: 1000,
                messages: [
                    {role: 'system', content: sys_prompt},
                    ...results.rows,
                    {role: 'user', content: message}
                ]
            })
        })

        const data = await response.json()
        const reply = data.choices[0].message.content

        const write = await pool.query(
            `INSERT INTO chat_messages (session_id, role, content) 
            VALUES ($1, $2, $3), ($1, $4, $5)`, [sessionId, 'user', message, 'assistant', reply]
        )

        return res.status(200).json({reply, sessionId})
    } catch (err) {
        return res.status(400).json({error: err})
    }
})

router.get('/:sessionId', async (req, res) => {
    try{
        const result = await pool.query(
            `SELECT role, content FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC`, [req.params.sessionId]
        )

        return res.status(200).json({messages : result.rows})
    } catch (err) {
        return res.status(400).json({error: "Someting wong"})
    }
})

module.exports = router