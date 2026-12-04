const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config(); // fallback to cwd
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const adherenceRoutes = require('./routes/adherenceRoutes');
const Appointment = require('./models/Appointment');
const SlotHold = require('./models/SlotHold');

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = ['http://localhost:5173', 'http://localhost:5174'];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

// Create HTTP server and initialize Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

// Socket.IO authentication
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) {
        socket.data.user = user;
      }
    }
    socket.data.consultationRooms = new Set();
    next();
  } catch (err) {
    // allow unauthenticated socket connection for public slot status, but video consultation requires auth
    socket.data.consultationRooms = new Set();
    next();
  }
});

// Attach io instance to express app so routes can access it via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  // WebRTC Video Consultation signaling
  socket.on('consultation:join', async ({ appointmentId } = {}) => {
    try {
      if (!appointmentId || !/^[a-f\d]{24}$/i.test(appointmentId)) throw new Error('Invalid appointment ID.');
      const appointment = await Appointment.findById(appointmentId);
      if (!appointment || !['Confirmed', 'Completed'].includes(appointment.status)) {
        throw new Error('Video visits are available for confirmed appointments.');
      }
      const user = socket.data.user;
      if (!user) throw new Error('Please sign in to join the video consultation.');
      let allowed = appointment.patientId.equals(user._id);
      if (user.role === 'doctor') {
        const doctor = await Doctor.findOne({ userId: user._id });
        allowed = Boolean(doctor && doctor._id.equals(appointment.doctorId));
      }
      if (!allowed) throw new Error('You are not authorized for this appointment visit.');

      const room = `consultation:${appointmentId}`;
      const roomSize = io.sockets.adapter.rooms.get(room)?.size || 0;
      if (roomSize >= 2) throw new Error('This consultation already has maximum participants.');

      socket.join(room);
      socket.data.consultationRooms.add(room);
      if (roomSize === 1) socket.to(room).emit('consultation:peer-joined');
    } catch (error) {
      socket.emit('consultation:error', error.message || 'Unable to join consultation.');
    }
  });

  socket.on('consultation:signal', ({ appointmentId, type, description, candidate } = {}) => {
    const room = `consultation:${appointmentId}`;
    if (!socket.data.consultationRooms.has(room) || !['offer', 'answer', 'candidate'].includes(type)) return;
    socket.to(room).emit('consultation:signal', { type, description, candidate });
  });

  socket.on('consultation:leave', ({ appointmentId } = {}) => {
    const room = `consultation:${appointmentId}`;
    if (!socket.data.consultationRooms.has(room)) return;
    socket.leave(room);
    socket.data.consultationRooms.delete(room);
    socket.to(room).emit('consultation:peer-left');
  });

  // Doctor room for live slot reservations
  socket.on('join_doctor', (doctorId) => {
    if (doctorId) {
      socket.join(`doctor:${doctorId}`);
    }
  });

  socket.on('leave_doctor', (doctorId) => {
    if (doctorId) {
      socket.leave(`doctor:${doctorId}`);
    }
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/adherence', adherenceRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Server error' });
});

async function syncDatabaseIndexes() {
  try {
    const collection = Appointment.collection;
    const indexes = await collection.indexes();
    const oldIndex = indexes.find((idx) => idx.name === 'doctorId_1_date_1_timeSlot_1');

    // If existing index lacks partialFilterExpression, drop it so Mongoose can rebuild it with partial filter
    if (oldIndex && !oldIndex.partialFilterExpression) {
      console.log('Dropping legacy appointment unique index without partial filter...');
      await collection.dropIndex('doctorId_1_date_1_timeSlot_1');
    }

    await Appointment.syncIndexes();
    await SlotHold.syncIndexes();
    console.log('Appointment & SlotHold indexes synced successfully.');
  } catch (err) {
    console.warn('Index sync notice:', err.message);
  }
}

connectDB()
  .then(async () => {
    await syncDatabaseIndexes();
    server.listen(port, () => console.log(`API & WebSocket server listening on port ${port}`));
  })
  .catch((error) => {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  });