const Doctor = require('../models/Doctor');

function defaultAvailability(daysAhead = 14) {
  const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];
  const availability = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  // Generate starting from today (offset = 0) to daysAhead
  for (let offset = 0; offset <= daysAhead; offset += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    if (date.getDay() === 0) continue; // Skip Sundays
    availability.push({
      date: date.toISOString().slice(0, 10),
      timeSlots: [...timeSlots],
    });
  }

  return availability;
}

function filterFutureAvailability(availability = [], daysAhead = 14) {
  const todayStr = new Date().toISOString().slice(0, 10);
  let future = (availability || []).filter((slot) => slot.date >= todayStr);

  if (future.length < 5) {
    const existingDates = new Set(future.map((s) => s.date));
    const fresh = defaultAvailability(daysAhead);
    for (const f of fresh) {
      if (f.date >= todayStr && !existingDates.has(f.date)) {
        future.push(f);
      }
    }
    future.sort((a, b) => a.date.localeCompare(b.date));
  }

  return future;
}

async function ensureDoctorProfile(user) {
  const existing = await Doctor.findOne({ userId: user._id });
  const todayStr = new Date().toISOString().slice(0, 10);

  if (existing) {
    // If existing availability is empty or contains past dates, update it to future dates
    const hasValidFuture = existing.availability?.some((s) => s.date >= todayStr);
    if (!hasValidFuture || (existing.availability?.length || 0) < 5) {
      existing.availability = filterFutureAvailability(existing.availability);
      await existing.save();
    }
    return existing;
  }

  return Doctor.create({
    userId: user._id,
    specialization: user.specialty || 'General Medicine',
    experience: user.experience || 0,
    fees: 500,
    availability: defaultAvailability(),
  });
}

async function syncDoctorProfiles(users) {
  await Promise.all(users.map((user) => ensureDoctorProfile(user)));
}

module.exports = { defaultAvailability, filterFutureAvailability, ensureDoctorProfile, syncDoctorProfiles };
