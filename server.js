require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3000;

// File-based storage
const USERS_FILE = path.join(__dirname, 'users.json');

// Load users from file
async function loadUsers() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

// Save users to file
async function saveUsers(users) {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

// Initialize users file if it doesn't exist
async function initUsersFile() {
    try {
        await fs.access(USERS_FILE);
    } catch {
        await saveUsers([]);
    }
}

initUsersFile();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('src/public'));
app.use(session({
    secret: process.env.SESSION_SECRET || 'prank-secret-key',
    resave: false,
    saveUninitialized: false
}));

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/public/index.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/public/signup.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/public/login.html'));
});

app.get('/dashboard', (req, res) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    res.sendFile(path.join(__dirname, 'src/public/dashboard.html'));
});

app.get('/withdraw', (req, res) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    res.sendFile(path.join(__dirname, 'src/public/withdraw.html'));
});

// API Routes
app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, password, confirmPassword, referralCode } = req.body;

        if (password !== confirmPassword) {
            return res.json({ success: false, message: 'Passwords do not match' });
        }

        const users = await loadUsers();
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
            return res.json({ success: false, message: 'Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newReferralCode = 'REF' + Math.random().toString(36).substring(2, 8).toUpperCase();

        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password: hashedPassword,
            referralCode: newReferralCode,
            balance: 500,
            lastSpin: null,
            referredBy: referralCode || null
        };

        users.push(newUser);
        await saveUsers(users);
        req.session.userId = newUser.id;
        res.json({ success: true, message: 'Signup successful' });
    } catch (error) {
        console.error('Signup error:', error);
        res.json({ success: false, message: 'Error creating account' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const users = await loadUsers();
        const user = users.find(u => u.email === email);

        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.json({ success: false, message: 'Invalid credentials' });
        }

        req.session.userId = user.id;
        res.json({ success: true, message: 'Login successful' });
    } catch (error) {
        console.error('Login error:', error);
        res.json({ success: false, message: 'Error logging in' });
    }
});

app.get('/api/user', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }

    try {
        const users = await loadUsers();
        const user = users.find(u => u.id === req.session.userId);
        
        if (!user) {
            return res.json({ success: false, message: 'User not found' });
        }
        
        res.json({
            success: true,
            user: {
                name: user.name,
                email: user.email,
                balance: user.balance,
                referralCode: user.referralCode,
                lastSpin: user.lastSpin
            }
        });
    } catch (error) {
        console.error('User fetch error:', error);
        res.json({ success: false, message: 'Error fetching user data' });
    }
});

app.post('/api/spin', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }

    try {
        const users = await loadUsers();
        const userIndex = users.findIndex(u => u.id === req.session.userId);
        
        if (userIndex === -1) {
            return res.json({ success: false, message: 'User not found' });
        }
        
        const user = users[userIndex];
        const now = new Date();
        const lastSpin = user.lastSpin ? new Date(user.lastSpin) : null;

        // Check if 24 hours have passed since last spin
        if (lastSpin && (now - lastSpin) < 24 * 60 * 60 * 1000) {
            const hoursLeft = Math.ceil((24 * 60 * 60 * 1000 - (now - lastSpin)) / (60 * 60 * 1000));
            return res.json({ success: false, message: `Wait ${hoursLeft} hours before spinning again` });
        }

        // Random reward
        const rewards = [0, 5, 10, 30, 50];
        const reward = rewards[Math.floor(Math.random() * rewards.length)];

        user.balance += reward;
        user.lastSpin = now;
        users[userIndex] = user;
        await saveUsers(users);

        res.json({ success: true, reward, newBalance: user.balance });
    } catch (error) {
        console.error('Spin error:', error);
        res.json({ success: false, message: 'Error spinning wheel' });
    }
});

app.post('/api/watch-ad', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }

    try {
        const users = await loadUsers();
        const userIndex = users.findIndex(u => u.id === req.session.userId);
        
        if (userIndex === -1) {
            return res.json({ success: false, message: 'User not found' });
        }
        
        users[userIndex].balance += 15;
        await saveUsers(users);

        res.json({ success: true, reward: 15, newBalance: users[userIndex].balance });
    } catch (error) {
        console.error('Watch ad error:', error);
        res.json({ success: false, message: 'Error watching ad' });
    }
});

app.post('/api/refer', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }

    try {
        const users = await loadUsers();
        const userIndex = users.findIndex(u => u.id === req.session.userId);
        
        if (userIndex === -1) {
            return res.json({ success: false, message: 'User not found' });
        }
        
        users[userIndex].balance += 50;
        await saveUsers(users);

        res.json({ success: true, reward: 50, newBalance: users[userIndex].balance });
    } catch (error) {
        console.error('Refer error:', error);
        res.json({ success: false, message: 'Error processing referral' });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true, message: 'Logged out' });
});

app.get('/invite/:referralCode', (req, res) => {
    res.redirect('/');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
