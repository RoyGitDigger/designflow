const express = require('express');
const cors = require('cors');
const multer = require('multer');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Setup upload directories
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

// Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage });

// HTTP + WebSocket server
const server = http.createServer(app);
const wss    = new WebSocket.Server({ server });

// ─── In-memory store (no brand names) ───────────────────────────────────────
let assets = [
  {
    id: 'asset-air-concept-2026',
    name: 'Air Concept 2026 – Innovation Series',
    description:
      'Next-generation footwear concept featuring recycled air-cushion units, honeycomb knit pattern, and custom traction pod structures engineered for maximum responsiveness.',
    status: 'draft',
    team: 'Footwear Innovation',
    createdBy: 'Jordan Rivers',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    fileUrl: 'http://localhost:3000/uploads/concept-2026.jpg',
    fileType: 'image/jpeg',
    fileSize: 2450000,
    tags: ['Footwear', 'Concept', 'Recycled', 'Innovation'],
    version: 1,
  },
  {
    id: 'asset-trail-runner-colorway',
    name: 'Trail Runner X5 – Volt & Obsidian Colorway',
    description:
      'Off-road trail silhouette using ReactX foam, GORE-TEX waterproof layer, and a rugged outsole system. Volt & Obsidian colorway swatch prototype ready for review.',
    status: 'in_review',
    team: 'Footwear Design',
    createdBy: 'Sarah Jenkins',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    fileUrl: 'http://localhost:3000/uploads/trail-runner.jpg',
    fileType: 'image/jpeg',
    fileSize: 1850000,
    tags: ['Running', 'Trail', 'Volt', 'Colorway'],
    version: 2,
  },
  {
    id: 'asset-windbreaker-techpack',
    name: 'Windbreaker Jacket – Renewal Tech Pack',
    description:
      'Technical drawings and material specs for the apparel renewal program. 100% recycled polyester shell, water-resistant zippers, and retro chevron silhouette pattern.',
    status: 'approved',
    team: 'Apparel Design',
    createdBy: 'Marcus Vance',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    fileUrl: 'http://localhost:3000/uploads/windbreaker.pdf',
    fileType: 'application/pdf',
    fileSize: 4200000,
    tags: ['Apparel', 'Windbreaker', 'Recycled', 'TechPack'],
    version: 3,
  },
];

let comments = [
  {
    id: 'c1',
    assetId: 'asset-trail-runner-colorway',
    userId: 'u2',
    userName: 'Sarah Jenkins',
    content: 'Initial submission of the Volt/Obsidian colorways. Thoughts on contrast ratio?',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'c2',
    assetId: 'asset-trail-runner-colorway',
    userId: 'u3',
    userName: 'Marcus Vance',
    content: 'The Volt accents look very sharp — will stand out on trail. Ready to push to review.',
    createdAt: new Date(Date.now() - 1.5 * 86400000).toISOString(),
  },
  {
    id: 'c3',
    assetId: 'asset-windbreaker-techpack',
    userId: 'u4',
    userName: 'David Miller',
    content: 'All materials passed lifecycle criteria. Approved for production run.',
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
  },
];

let notifications = [
  {
    id: 'n1',
    userId: 'all',
    type: 'status_change',
    message: 'Windbreaker Jacket Tech Pack was Approved for production',
    assetId: 'asset-windbreaker-techpack',
    assetName: 'Windbreaker Jacket – Renewal Tech Pack',
    read: false,
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
  },
  {
    id: 'n2',
    userId: 'all',
    type: 'comment',
    message: 'Sarah Jenkins commented on Trail Runner X5 Colorway',
    assetId: 'asset-trail-runner-colorway',
    assetName: 'Trail Runner X5 – Volt & Obsidian Colorway',
    read: false,
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

// ─── WebSocket broadcast ─────────────────────────────────────────────────────
function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(data));
  });
}

// ─── Routes ──────────────────────────────────────────────────────────────────

// 0. Health check / root
app.get('/', (req, res) => {
  res.json({
    service: 'DesignFlow Mock API',
    version: '1.0.0',
    status: 'operational',
    endpoints: [
      'GET  /assets',
      'GET  /assets/:id',
      'POST /assets/upload',
      'PATCH /assets/:id',
      'GET  /assets/:id/comments',
      'POST /assets/:id/comments',
      'GET  /notifications',
      'PATCH /notifications/:id/read',
    ],
  });
});

// 1. Get all assets
app.get('/assets', (req, res) => {
  const { status, team, q } = req.query;
  let result = [...assets];
  if (status) result = result.filter(a => a.status === status);
  if (team)   result = result.filter(a => a.team.toLowerCase() === team.toLowerCase());
  if (q) {
    const s = q.toLowerCase();
    result = result.filter(a =>
      a.name.toLowerCase().includes(s) ||
      a.description.toLowerCase().includes(s) ||
      a.tags.some(t => t.toLowerCase().includes(s))
    );
  }
  res.json(result);
});

// 2. Get asset by ID
app.get('/assets/:id', (req, res) => {
  const asset = assets.find(a => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });
  res.json(asset);
});

// 3. Upload new asset
app.post('/assets/upload', upload.single('file'), (req, res) => {
  const { name, description, team, tags } = req.body;
  if (!name || !team) return res.status(400).json({ error: 'Name and team are required' });

  const assetId = uuidv4();
  const fileUrl = req.file
    ? `http://localhost:3000/uploads/${req.file.filename}`
    : 'http://localhost:3000/uploads/placeholder.jpg';

  const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : (tags || []);

  const newAsset = {
    id: assetId,
    name,
    description: description || '',
    status: 'draft',
    team,
    createdBy: 'Jordan Rivers',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    fileUrl,
    fileType: req.file ? req.file.mimetype : 'image/jpeg',
    fileSize: req.file ? req.file.size : 0,
    tags: parsedTags,
    version: 1,
  };

  assets.unshift(newAsset);
  console.log(`[DynamoDB] Created item in AssetsTable: PK=ASSET#${assetId}`);
  res.status(201).json(newAsset);
});

// 4. Update asset status (simulates Step Functions)
app.patch('/assets/:id', (req, res) => {
  const { status } = req.body;
  const idx = assets.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Asset not found' });

  const valid = ['draft', 'in_review', 'approved', 'rejected', 'archived'];
  if (!status || !valid.includes(status))
    return res.status(400).json({ error: 'Invalid status' });

  const asset    = assets[idx];
  const oldStatus = asset.status;
  asset.status   = status;
  asset.updatedAt = new Date().toISOString();

  console.log(`\n[StepFunctions] Workflow: ${asset.name} → ${oldStatus} → ${status}`);
  console.log(`[DynamoDB] GSI ByStatusIndex updated`);
  console.log(`[SNS] Published to DesignFlowNotifications topic`);
  console.log(`[SQS] Message enqueued → ProcessNotificationLambda invoked`);

  const notif = {
    id: uuidv4(),
    userId: 'all',
    type: 'status_change',
    message: `"${asset.name}" moved to ${status.replace('_', ' ').toUpperCase()}`,
    assetId: asset.id,
    assetName: asset.name,
    read: false,
    createdAt: new Date().toISOString(),
  };
  notifications.unshift(notif);
  broadcast({ type: 'notification', data: notif });

  res.json(asset);
});

// 5. Get comments
app.get('/assets/:id/comments', (req, res) => {
  const result = comments
    .filter(c => c.assetId === req.params.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(result);
});

// 6. Post comment
app.post('/assets/:id/comments', (req, res) => {
  const { content, userName } = req.body;
  if (!content) return res.status(400).json({ error: 'Content is required' });

  const asset = assets.find(a => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  const comment = {
    id: uuidv4(),
    assetId: req.params.id,
    userId: 'u1',
    userName: userName || 'Jordan Rivers',
    content,
    createdAt: new Date().toISOString(),
  };
  comments.push(comment);

  const notif = {
    id: uuidv4(),
    userId: 'all',
    type: 'comment',
    message: `${comment.userName} commented on "${asset.name}"`,
    assetId: asset.id,
    assetName: asset.name,
    read: false,
    createdAt: new Date().toISOString(),
  };
  notifications.unshift(notif);
  broadcast({ type: 'notification', data: notif });

  console.log(`[DynamoDB] Saved comment PK=COMMENT#${comment.id}`);
  res.status(201).json(comment);
});

// 7. Get notifications
app.get('/notifications', (req, res) => res.json(notifications));

// 8. Mark notification read
app.patch('/notifications/:id/read', (req, res) => {
  const notif = notifications.find(n => n.id === req.params.id);
  if (!notif) return res.status(404).json({ error: 'Notification not found' });
  notif.read = true;
  res.json(notif);
});

// WebSocket connection
wss.on('connection', (ws) => {
  console.log('[WebSocket] Client connected');
  ws.on('close', () => console.log('[WebSocket] Client disconnected'));
});

// Start
server.listen(port, () => {
  console.log(`\n  DesignFlow Mock API  →  http://localhost:${port}`);
  console.log(`  WebSocket            →  ws://localhost:${port}`);
  console.log(`  Status               →  Operational\n`);
});
