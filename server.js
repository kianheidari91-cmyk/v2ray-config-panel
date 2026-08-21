const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Database setup
const db = new sqlite3.Database('./data/config.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS configs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL,
      data_limit INTEGER NOT NULL,
      expiry_date TEXT NOT NULL,
      config TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
}

// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
};

// Routes

// Register
app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const userId = uuidv4();

  db.run(
    `INSERT INTO users (id, username, password) VALUES (?, ?, ?)`,
    [userId, username, hashedPassword],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Username already exists' });
      }
      res.json({ message: 'User registered successfully' });
    }
  );
});

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  db.get(
    `SELECT * FROM users WHERE username = ?`,
    [username],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      req.session.user = { id: user.id, username: user.username };
      res.json({ message: 'Logged in successfully', user: req.session.user });
    }
  );
});

// Logout
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/user', isAuthenticated, (req, res) => {
  res.json({ user: req.session.user });
});

// Add new user (sub-user/client)
app.post('/api/users', isAuthenticated, (req, res) => {
  const { username, dataLimit, expiryDate } = req.body;

  if (!username || !dataLimit || !expiryDate) {
    return res.status(400).json({ error: 'All fields required' });
  }

  const configId = uuidv4();
  const config = generateV2RayConfig(username, dataLimit, expiryDate);

  db.run(
    `INSERT INTO configs (id, user_id, username, data_limit, expiry_date, config)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [configId, req.session.user.id, username, dataLimit, expiryDate, JSON.stringify(config)],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create config' });
      }
      res.json({
        message: 'User config created successfully',
        config: { id: configId, username, dataLimit, expiryDate }
      });
    }
  );
});

// Get all user configs
app.get('/api/users', isAuthenticated, (req, res) => {
  db.all(
    `SELECT id, username, data_limit, expiry_date, created_at FROM configs WHERE user_id = ?`,
    [req.session.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ configs: rows });
    }
  );
});

// Get config by ID
app.get('/api/config/:id', isAuthenticated, (req, res) => {
  db.get(
    `SELECT * FROM configs WHERE id = ? AND user_id = ?`,
    [req.params.id, req.session.user.id],
    (err, row) => {
      if (err || !row) {
        return res.status(404).json({ error: 'Config not found' });
      }
      res.json({ config: JSON.parse(row.config) });
    }
  );
});

// Delete config
app.delete('/api/config/:id', isAuthenticated, (req, res) => {
  db.run(
    `DELETE FROM configs WHERE id = ? AND user_id = ?`,
    [req.params.id, req.session.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to delete config' });
      }
      res.json({ message: 'Config deleted successfully' });
    }
  );
});

// Generate V2Ray Config
function generateV2RayConfig(username, dataLimit, expiryDate) {
  const uuid = uuidv4();
  return {
    version: '2',
    stats: {},
    api: {
      tag: 'api',
      services: ['StatsService']
    },
    policy: {
      levels: {
        0: {
          handshake: 4,
          connIdle: 300,
          uplinkOnly: 2,
          downlinkOnly: 5,
          statsUserUplink: true,
          statsUserDownlink: true
        }
      },
      system: {
        statsInboundDownlink: true,
        statsInboundUplink: true,
        statsOutboundDownlink: true,
        statsOutboundUplink: true
      }
    },
    inbounds: [
      {
        port: 10808,
        protocol: 'vmess',
        settings: {
          clients: [
            {
              id: uuid,
              alterId: 64,
              email: `${username}@v2ray`,
              level: 0
            }
          ]
        },
        tag: 'in-vmess'
      },
      {
        port: 10809,
        protocol: 'socks',
        settings: {
          auth: 'noauth',
          udp: false,
          userLevel: 0
        },
        tag: 'in-socks'
      },
      {
        listen: '127.0.0.1',
        port: 10085,
        protocol: 'dokodemo-door',
        settings: {
          address: '127.0.0.1'
        },
        tag: 'api'
      }
    ],
    outbounds: [
      {
        protocol: 'freedom',
        settings: {
          domainStrategy: 'UseIP'
        },
        tag: 'direct'
      },
      {
        protocol: 'blackhole',
        tag: 'blocked'
      }
    ],
    routing: {
      rules: [
        {
          type: 'field',
          inboundTag: ['api'],
          outboundTag: 'api',
          enabled: true
        }
      ]
    },
    metadata: {
      username: username,
      dataLimit: `${dataLimit}GB`,
      expiryDate: expiryDate,
      createdAt: new Date().toISOString()
    }
  };
}

// Serve static files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
