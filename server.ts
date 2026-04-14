import express from 'express';
import { createServer as createViteServer } from 'vite';
import { Server } from 'socket.io';
import http from 'http';
import cors from 'cors';
import path from 'path';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

const PORT = 3000;

app.use(cors());
app.use(express.json());

// Store the latest data in memory for new connections
let latestData = {
  ph: 7.0,
  turbidity: 0,
  tds: 0,
  temperature: 25,
  lat: 23.8103,
  lng: 90.4125,
  timestamp: new Date().toISOString(),
  score: 0,
  level: 'Clean',
  color: 'blue'
};

// Pollution Scoring Logic
function calculatePollution(data: any) {
  let score = 0;

  // pH: Ideal is 6.5 - 8.5. 
  // If pH is 7, penalty is 0. If pH is 4 or 10, penalty is high.
  const phDiff = Math.abs(data.ph - 7.0);
  score += phDiff * 10; // Max ~30-40

  // Turbidity: Ideal < 5 NTU. 
  // Let's say 0-5 is 0 penalty, 5-50 is moderate, >50 is high.
  if (data.turbidity > 5) {
    score += Math.min((data.turbidity - 5) * 0.5, 30);
  }

  // TDS: Ideal < 300 ppm.
  if (data.tds > 300) {
    score += Math.min((data.tds - 300) * 0.05, 30);
  }

  // Temperature: Ideal 20-30 °C.
  if (data.temperature < 20) {
    score += (20 - data.temperature) * 2;
  } else if (data.temperature > 30) {
    score += (data.temperature - 30) * 2;
  }

  // Cap score at 100
  score = Math.min(Math.max(Math.round(score), 0), 100);

  let level = 'Clean';
  let color = 'blue';

  if (score <= 20) {
    level = 'Clean';
    color = 'blue';
  } else if (score <= 40) {
    level = 'Safe';
    color = 'green';
  } else if (score <= 60) {
    level = 'Moderate';
    color = 'yellow';
  } else if (score <= 80) {
    level = 'Polluted';
    color = 'orange';
  } else {
    level = 'Highly Polluted';
    color = 'red';
  }

  return { score, level, color };
}

// API Endpoint for ESP32
app.post('/api/data', (req, res) => {
  const data = req.body;
  
  if (data.ph === undefined || data.turbidity === undefined || data.tds === undefined || data.temperature === undefined) {
    return res.status(400).json({ error: 'Missing sensor data' });
  }

  const { score, level, color } = calculatePollution(data);

  const processedData = {
    ...data,
    lat: data.lat || 23.8103,
    lng: data.lng || 90.4125,
    timestamp: data.timestamp || new Date().toISOString(),
    score,
    level,
    color
  };

  latestData = processedData;

  // Broadcast to all connected clients
  io.emit('sensor-data', processedData);

  res.json({
    success: true,
    score,
    level,
    color
  });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  // Send the latest data immediately upon connection
  socket.emit('sensor-data', latestData);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
