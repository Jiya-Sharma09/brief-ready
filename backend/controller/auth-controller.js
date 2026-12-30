const pool = require('../../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

async function register(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email, and password' });
    }
    
    // Hash password and save to DB
    const passwordHash = await bcrypt.hash(password, 10);
    
    
    const result = await pool.query(
      'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username', 
      [username, email, passwordHash]
    );

    res.status(201).json({ 
      message: 'User registered successfully',
      user: result.rows[0] //RETURNING id so you can send the new user's ID back to the frontend!
    });

  } catch (error) {
    // Check if it's a duplicate email error from Postgres
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Email already exists' });
    }
    res.status(500).json({ message: 'Registration failed', error: error.message });
  } 
}

async function login(req, res) {
    try {
        const { email, password } = req.body;

        if(!email || !password) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        // Fetch user from DB
        const result = await pool.query(
            'SELECT id, username, password FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Compare provided password with hashed password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id}, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.status(200).json({ 
            message: 'Login successful',
            user: { id: user.id, username: user.username, email: email },
            token: token
        });

    } catch (error) {
        res.status(500).json({ message: 'Login failed', error: error.message });
    }
}

module.exports = { register, login }; 