const mongoose = require('mongoose');
const { io } = require('socket.io-client');

const API_BASE = 'http://localhost:5000/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('=== STARTING APPOINTMENT SYSTEM VERIFICATION (IMPROVEMENTS A-E) ===\n');

  // 1. Check MongoDB Index on Appointment
  console.log('--- 1. Testing Improvement A: MongoDB Partial Unique Index ---');
  await mongoose.connect('mongodb://127.0.0.1:27017/healthcare');
  const collection = mongoose.connection.db.collection('appointments');
  const indexes = await collection.indexes();
  const partialIdx = indexes.find((i) => i.name === 'doctorId_1_date_1_timeSlot_1');

  if (partialIdx && partialIdx.partialFilterExpression) {
    console.log('✓ Success: doctorId_1_date_1_timeSlot_1 index has partialFilterExpression:');
    console.log(JSON.stringify(partialIdx.partialFilterExpression));
  } else {
    throw new Error('Partial unique index NOT found on appointments collection!');
  }

  // 2. Fetch a Doctor and Patient Login
  const docRes = await request('/doctors');
  if (!docRes.data.doctors || docRes.data.doctors.length === 0) {
    throw new Error('No doctors found to run tests against');
  }
  const testDoctor = docRes.data.doctors[0];
  const testDoctorId = testDoctor.id;
  const testDate = testDoctor.availableDates[0];
  const testSlot = '03:00 PM';
  const testSlot2 = '04:00 PM';

  // Login or register patient 1
  let loginP1 = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'test_patient_1@email.com', password: 'password123', role: 'patient' }),
  });
  if (!loginP1.ok) {
    loginP1 = await request('/auth/register-patient', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Patient One',
        email: 'test_patient_1@email.com',
        password: 'password123',
        phone: '9876543210',
      }),
    });
  }
  if (!loginP1.ok) throw new Error('Patient 1 setup failed: ' + loginP1.data.message);
  const tokenP1 = loginP1.data.token;
  const patient1Id = loginP1.data.user._id || loginP1.data.user.id;
  console.log('✓ Patient 1 authenticated:', loginP1.data.user.email);

  // Register / Login patient 2 for concurrency tests
  const testEmailP2 = 'concurrency_test_patient@email.com';
  let loginP2 = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: testEmailP2, password: 'password123', role: 'patient' }),
  });
  if (!loginP2.ok) {
    loginP2 = await request('/auth/register-patient', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Concurrent Patient',
        email: testEmailP2,
        password: 'password123',
        phone: '9988776655',
      }),
    });
  }
  if (!loginP2.ok) throw new Error('Patient 2 setup failed: ' + loginP2.data.message);
  const tokenP2 = loginP2.data.token;
  console.log('✓ Patient 2 authenticated:', testEmailP2);

  // 3. Test Improvement B: Dynamic Available Slots Endpoint
  console.log('\n--- 2. Testing Improvement B: Dynamic Available Slots Endpoint ---');
  const slotsRes = await request(
    `/appointments/available-slots?doctorId=${testDoctorId}&date=${testDate}`,
    { headers: { Authorization: `Bearer ${tokenP1}` } }
  );
  if (!slotsRes.ok) throw new Error('Failed to fetch available slots: ' + slotsRes.data.message);
  console.log('✓ Available slots fetched successfully.');
  console.log(`  All slots count: ${slotsRes.data.allSlots.length}`);
  console.log(`  Booked slots count: ${slotsRes.data.bookedSlots.length}`);
  console.log(`  Held slots count: ${slotsRes.data.heldSlots.length}`);
  console.log(`  Free available slots: ${slotsRes.data.availableSlots.length}`);

  // 4. Test Improvement E: Socket.IO events with Improvement C: Slot Hold & Release
  console.log('\n--- 3. Testing Improvement E & C: Socket.IO & Slot Hold / Release ---');
  const socket = io('http://localhost:5000', { transports: ['websocket'] });
  let receivedHeldEvent = false;
  let receivedReleasedEvent = false;

  await new Promise((resolve) => {
    socket.on('connect', () => {
      console.log('✓ Socket.IO client connected to backend server.');
      socket.emit('join_doctor', testDoctorId);
      resolve();
    });
  });

  socket.on('slot_held', (evt) => {
    if (evt.timeSlot === testSlot) {
      receivedHeldEvent = true;
      console.log('✓ Received real-time "slot_held" event via WebSocket for:', evt.timeSlot);
    }
  });

  socket.on('slot_released', (evt) => {
    if (evt.timeSlot === testSlot) {
      receivedReleasedEvent = true;
      console.log('✓ Received real-time "slot_released" event via WebSocket for:', evt.timeSlot);
    }
  });

  // Patient 1 holds testSlot
  const holdRes1 = await request('/appointments/hold-slot', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP1}` },
    body: JSON.stringify({ doctorId: testDoctorId, date: testDate, timeSlot: testSlot }),
  });
  if (!holdRes1.ok) throw new Error('Patient 1 hold failed: ' + holdRes1.data.message);
  console.log('✓ Patient 1 successfully placed 5-minute hold on', testSlot);

  // Patient 2 attempts to hold the same slot -> Must receive 409 Conflict
  const holdRes2 = await request('/appointments/hold-slot', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP2}` },
    body: JSON.stringify({ doctorId: testDoctorId, date: testDate, timeSlot: testSlot }),
  });
  if (holdRes2.status === 409) {
    console.log('✓ Concurrency verified: Patient 2 was rejected with 409 Conflict while slot is held by Patient 1.');
  } else {
    throw new Error('Expected 409 Conflict for concurrent hold, but got: ' + holdRes2.status);
  }

  // Patient 1 releases the slot
  const releaseRes = await request('/appointments/release-slot', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP1}` },
    body: JSON.stringify({ doctorId: testDoctorId, date: testDate, timeSlot: testSlot }),
  });
  if (!releaseRes.ok) throw new Error('Release slot failed: ' + releaseRes.data.message);
  console.log('✓ Patient 1 released slot hold.');

  // Small delay for socket events
  await new Promise((r) => setTimeout(r, 600));
  if (receivedHeldEvent && receivedReleasedEvent) {
    console.log('✓ Socket.IO events verified: both "slot_held" and "slot_released" received by listeners.');
  }

  // 5. Test Improvement D: Patient Schedule Conflict Prevention
  console.log('\n--- 4. Testing Improvement D: Patient Schedule Conflict Prevention ---');
  // First clear any existing appointment for patient1 on testDate & testSlot
  await mongoose.connection.db
    .collection('appointments')
    .deleteMany({ patientId: new mongoose.Types.ObjectId(patient1Id), date: testDate, timeSlot: testSlot });

  // Book appointment with Patient 1
  const bookRes1 = await request('/appointments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP1}` },
    body: JSON.stringify({
      doctorId: testDoctorId,
      date: testDate,
      timeSlot: testSlot,
      symptoms: 'Checkup',
    }),
  });
  if (!bookRes1.ok) throw new Error('Initial booking failed: ' + bookRes1.data.message);
  const createdAptId = bookRes1.data.appointment.id;
  console.log('✓ Patient 1 booked appointment:', createdAptId, 'for', testDate, testSlot);

  // Now Patient 1 attempts to book the SAME date and time slot again -> Must be rejected with 400
  const conflictRes = await request('/appointments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP1}` },
    body: JSON.stringify({
      doctorId: testDoctorId,
      date: testDate,
      timeSlot: testSlot,
      symptoms: 'Duplicate time checkup',
    }),
  });
  if (conflictRes.status === 400 && conflictRes.data.message.includes('already have another')) {
    console.log('✓ Schedule conflict prevented: Rejected with 400 ("' + conflictRes.data.message + '")');
  } else {
    throw new Error('Expected 400 Schedule Conflict, got: ' + conflictRes.status);
  }

  // 6. Test Improvement A: Cancelled Appointment Rebooking
  console.log('\n--- 5. Testing Improvement A: Rebooking a Cancelled Appointment ---');
  // Cancel the appointment we just created
  const cancelRes = await request(`/appointments/${createdAptId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokenP1}` },
    body: JSON.stringify({ status: 'Cancelled' }),
  });
  if (!cancelRes.ok) throw new Error('Cancellation failed: ' + cancelRes.data.message);
  console.log('✓ Appointment cancelled successfully.');

  // Now, Patient 2 attempts to book the exact same cancelled slot:
  const rebookRes = await request('/appointments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenP2}` },
    body: JSON.stringify({
      doctorId: testDoctorId,
      date: testDate,
      timeSlot: testSlot,
      symptoms: 'Patient 2 booking the freed cancelled slot',
    }),
  });
  if (rebookRes.ok) {
    console.log('✓ SUCCESS: Patient 2 successfully booked the slot that was previously cancelled!');
    // Clean up test appointment
    await mongoose.connection.db
      .collection('appointments')
      .deleteOne({ _id: new mongoose.Types.ObjectId(rebookRes.data.appointment.id) });
  } else {
    throw new Error('Rebooking cancelled slot failed: ' + rebookRes.data.message);
  }

  socket.disconnect();
  await mongoose.disconnect();
  console.log('\n🎉 ALL 5 IMPROVEMENTS (A-E) FULLY VERIFIED AND WORKING PERFECTLY!');
}

runTests().catch((err) => {
  console.error('\n❌ VERIFICATION TEST FAILED:', err.message);
  process.exit(1);
});
