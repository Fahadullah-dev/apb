const express = require('express')
const pool = require('../db/pool')
const jwt = require('jsonwebtoken')

async function requireAuth(req, res, next){
    try{

        console.log('SECRET:', process.env.JWT_SECRET)
        console.log('HEADER:', req.headers['authorization'])

        const authHeader = req.headers['authorization']
        const token = authHeader && authHeader.split(' ')[1]

        if (!token) {
            return res.status(401).json({error: "No token provided"})
        }

        console.log('TOKEN:', token)
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = decoded
        next()
    } catch (err) {
        console.error('AUTH ERROR:', err.message)
        return res.status(500).json({ error: err.message })
    }
}

module.exports = {requireAuth}