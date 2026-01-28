const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const app = express();
const PORT = 3000;

// Middleware
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: true
}));

// --- MOCK DATA (Simulating Database) ---
const users = []; // Stores user data
const teams = []; // Stores team data
const challenges = [
    { id: 1, category: 'Crypt', title: 'Caesar Cipher', desc: 'Decrypt this...', flag: 'flag{romans}', points: 100 },
    { id: 2, category: 'Web', title: 'Inspect Me', desc: 'Check the source...', flag: 'flag{html_hero}', points: 150 },
    { id: 3, category: 'Forensic', title: 'Hidden Byte', desc: 'Find the hidden file...', flag: 'flag{magic_bytes}', points: 200 },
    { id: 4, category: 'Pwn', title: 'Buffer Overflow', desc: 'Crash the app...', flag: 'flag{segfault}', points: 300 }
];

// Middleware to check authentication
function isAuthenticated(req, res, next) {
    if (req.session.user) return next();
    res.redirect('/login');
}

// --- ROUTES BASED ON FLOWCHART ---

// 1. HOME
app.get('/', (req, res) => {
    res.render('home', { user: req.session.user });
});

// 2. ABOUT (Event, Organizers, Team)
app.get('/about', (req, res) => {
    res.render('about');
});

// 3. LOGIN / REGISTRATION
app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));

app.post('/register', (req, res) => {
    const { name, phone, email, college } = req.body;
    // Simple registration logic
    users.push({ name, email, phone, college, score: 0 });
    req.session.user = { name, email, team: null };
    res.redirect('/team'); // Flowchart: Reg -> Team Section
});

app.post('/login', (req, res) => {
    // Mock login (accepts any non-empty input for demo)
    const { email } = req.body;
    const user = users.find(u => u.email === email);
    if (user) {
        req.session.user = user;
        res.redirect('/team');
    } else {
        res.redirect('/register');
    }
});

// 4. TEAM SECTION (Create or Join)
app.get('/team', isAuthenticated, (req, res) => {
    res.render('team', { user: req.session.user, teams: teams });
});

app.post('/team/create', isAuthenticated, (req, res) => {
    const { teamName } = req.body;
    const teamCode = Math.random().toString(36).substring(7).toUpperCase(); // Auto-generated code
    const newTeam = { name: teamName, code: teamCode, members: [req.session.user.name], score: 0 };
    teams.push(newTeam);
    req.session.user.team = teamName;
    res.redirect('/challenges');
});

app.post('/team/join', isAuthenticated, (req, res) => {
    const { teamCode } = req.body;
    const team = teams.find(t => t.code === teamCode);
    if (team) {
        team.members.push(req.session.user.name);
        req.session.user.team = team.name;
        res.redirect('/challenges');
    } else {
        res.send("Invalid Team Code");
    }
});

// 5. CHALLENGES PAGE (The Core Logic)
app.get('/challenges', isAuthenticated, (req, res) => {
    // Group challenges by category as per flowchart
    const categories = ['Crypt', 'Web', 'Forensic', 'Pwn'];
    res.render('challenges', { challenges, categories, message: null });
});

// 6. SUBMIT FLAG
app.post('/submit-flag', isAuthenticated, (req, res) => {
    const { challengeId, flagInput } = req.body;
    const challenge = challenges.find(c => c.id == challengeId);
    
    // Logic: Correct vs Wrong
    if (challenge && flagInput === challenge.flag) {
        // Update Score (In a real app, update DB)
        const team = teams.find(t => t.name === req.session.user.team);
        if(team) team.score += challenge.points;
        
        res.render('challenges', { 
            challenges, 
            categories: ['Crypt', 'Web', 'Forensic', 'Pwn'], 
            message: { type: 'success', text: `CORRECT! You earned ${challenge.points} points.` } 
        });
    } else {
        res.render('challenges', { 
            challenges, 
            categories: ['Crypt', 'Web', 'Forensic', 'Pwn'], 
            message: { type: 'error', text: 'WRONG FLAG! Try again.' } 
        });
    }
});

// 7. SCOREBOARD
app.get('/scoreboard', (req, res) => {
    // Sort teams by score descending
    const sortedTeams = teams.sort((a, b) => b.score - a.score);
    res.render('scoreboard', { teams: sortedTeams });
});

// --- ADMIN PANEL LOGIC ---

// Simple Admin Check Middleware
// For this demo, we'll treat any user with email 'admin@voidsec.com' as an admin
function isAdmin(req, res, next) {
    if (req.session.user && req.session.user.email === 'admin@voidsec.com') {
        return next();
    }
    // For demo purposes, if you want to access it easily, just uncomment the line below:
    //return next(); 
    res.redirect('/login');
}

app.get('/admin', isAdmin, (req, res) => {
    // Mock Data based on the "Orbital CTF" image
    const adminStats = {
        cpu: 78,
        memory: 42,
        network: 92,
        // Mocking bar chart data
        traffic: [30, 45, 20, 60, 80, 50, 95, 40] 
    };

    const recentFlags = [
        { user: 'user_x99', task: 'Mainframe_L2', time: '2 mins ago', points: 500, type: 'pwn' },
        { user: 'neo_trinity', task: 'SQL_Injection_04', time: '14 mins ago', points: 250, type: 'web' },
        { user: 'ghost_shell', task: 'Vuln_DB', time: '32 mins ago', points: 100, type: 'forensic' }
    ];

    const deployments = [
        { name: 'node-alpha-01', status: 'Online', uptime: '14d 2h 12m', load: 'low' },
        { name: 'db-shard-cluster', status: 'Syncing', uptime: '0d 0h 45m', load: 'med' },
        { name: 'gateway-proxy-x', status: 'Online', uptime: '42d 11h 05m', load: 'low' }
    ];

    res.render('admin', { 
        user: req.session.user, 
        stats: adminStats, 
        recentFlags, 
        deployments,
        challenges // Pass existing challenges to manage
    });
});

// Route to Add New Challenge from Admin Panel
app.post('/admin/create-challenge', isAdmin, (req, res) => {
    const { title, category, points, desc, flag } = req.body;
    challenges.push({
        id: challenges.length + 1,
        title, category, points: parseInt(points), desc, flag
    });
    res.redirect('/admin');
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});