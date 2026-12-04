import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';

const MedicationContext = createContext(null);

const DEFAULT_MEAL_TIMES = {
  breakfast: '08:00',
  lunch: '13:00',
  dinner: '20:00',
  bedtime: '22:00',
};

// Predefined Non-Prescribed (OTC / Wellness) Medications automatically assigned to every new patient


// Web Audio API chime synthesizer
export function playAlarmChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.15);
      gain.gain.setValueAtTime(0.3, now + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.15);
      osc.stop(now + i * 0.15 + 0.45);
    });
  } catch (e) {
    console.warn('Audio chime notice:', e);
  }
}

function formatTime12h(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hours = h % 12 || 12;
  return `${hours.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
}

function addMinutesToTime(time24, minutesToAdd) {
  const [h, m] = time24.split(':').map(Number);
  const total = h * 60 + m + minutesToAdd;
  const modTotal = (total + 1440) % 1440;
  const newH = Math.floor(modTotal / 60);
  const newM = modTotal % 60;
  return `${newH.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}`;
}

export function MedicationProvider({ children }) {
  const { user, token } = useAuth();
  const userId = user?.id || user?._id || 'guest';
  const todayDateStr = new Date().toISOString().slice(0, 10);

  // 1. Meal times
  const [mealTimes, setMealTimesState] = useState(() => {
    try {
      const saved = localStorage.getItem(`healthcare_meal_times_${userId}`);
      return saved ? JSON.parse(saved) : DEFAULT_MEAL_TIMES;
    } catch {
      return DEFAULT_MEAL_TIMES;
    }
  });

  const setMealTimes = (newTimes) => {
    setMealTimesState(newTimes);
    try {
      localStorage.setItem(`healthcare_meal_times_${userId}`, JSON.stringify(newTimes));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  };

  // 2. Non-prescribed (OTC / Wellness / Custom) medicines per patient
  const [nonPrescribedMeds, setNonPrescribedMeds] = useState(() => {
  try {
    const storageKey = `healthcare_non_prescribed_${userId}`;
    const saved = localStorage.getItem(storageKey);

    // No saved medicines: start with an empty list.
    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    // Remove old predefined medicines but preserve personal medicines.
    const predefinedIds = ['otc-1', 'otc-2', 'otc-3', 'otc-4'];

    const cleanedMeds = parsed.filter(
      (med) => !predefinedIds.includes(med.id)
    );

    // Update saved data so the predefined medicines don't return.
    if (cleanedMeds.length !== parsed.length) {
      localStorage.setItem(
        storageKey,
        JSON.stringify(cleanedMeds)
      );
    }

    return cleanedMeds;
  } catch (error) {
    console.warn('Failed to load personal medicines:', error);
    return [];
  }
});

  // 3. Reminders toggled state map: { [medId]: boolean }
  const [reminderToggles, setReminderToggles] = useState(() => {
    try {
      const saved = localStorage.getItem(`healthcare_reminders_toggled_${userId}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleMedicationReminder = useCallback((id) => {
    setReminderToggles((prev) => {
      const current = prev[id] !== undefined ? prev[id] : true;
      const updated = { ...prev, [id]: !current };
      try {
        localStorage.setItem(`healthcare_reminders_toggled_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn('Reminder toggle save error:', e);
      }
      return updated;
    });
  }, [userId]);

  const addPersonalMedication = useCallback((medData) => {
    const newMed = {
      id: `custom-med-${Date.now()}`,
      name: medData.name,
      dosage: medData.dosage || '1 Dose',
      instruction: medData.instruction || 'As self-directed',
      timingCategory: medData.timingCategory || 'after_breakfast',
      type: 'non-prescribed',
      category: medData.category || 'Personal Supplement',
      doctorName: 'Self-Added Supplement',
      isCustom: true,
      remindersEnabled: true,
    };

    setNonPrescribedMeds((prev) => {
      const updated = [newMed, ...prev];
      try {
        localStorage.setItem(`healthcare_non_prescribed_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage save error:', e);
      }
      return updated;
    });
  }, [userId]);

  const deletePersonalMedication = useCallback((id) => {
    setNonPrescribedMeds((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem(`healthcare_non_prescribed_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage delete error:', e);
      }
      return updated;
    });
  }, [userId]);

  // 4. Dismissed / Deleted Follow-Up reminders
  const [dismissedFollowUps, setDismissedFollowUps] = useState(() => {
    try {
      const saved = localStorage.getItem(`healthcare_dismissed_followups_${userId}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const dismissFollowUpReminder = useCallback((id) => {
    setDismissedFollowUps((prev) => {
      const updated = [...prev, id];
      try {
        localStorage.setItem(`healthcare_dismissed_followups_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn('Dismiss save error:', e);
      }
      return updated;
    });
    setFollowUpReminders((prev) => prev.filter((r) => r.id !== id));
  }, [userId]);

  // 5. Taken Doses Today
  const [takenDoses, setTakenDoses] = useState(() => {
    try {
      const saved = localStorage.getItem(`healthcare_taken_doses_${userId}_${todayDateStr}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // 6. Historical Adherence Log
  const [adherenceHistory, setAdherenceHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(`healthcare_adherence_log_${userId}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 7. Live clock (updates every 10 seconds)
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  // 8. Prescriptions list from backend (doctor prescribed)
  const [prescriptions, setPrescriptions] = useState([]);
  useEffect(() => {
    if (!token || user?.role !== 'patient') return;
    fetch('http://localhost:5000/api/prescriptions/patient', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.prescriptions && data.prescriptions.length > 0) {
          const list = [];
          data.prescriptions.forEach((rx) => {
            (rx.medicines || []).forEach((m, idx) => {
              const instr = (m.instructions || '').toLowerCase();
              let timingCat = 'before_breakfast';
              if (instr.includes('after') && instr.includes('dinner')) timingCat = 'after_dinner';
              else if (instr.includes('after') && (instr.includes('lunch') || instr.includes('noon'))) timingCat = 'after_lunch';
              else if (instr.includes('before') && (instr.includes('dinner') || instr.includes('night'))) timingCat = 'before_dinner';
              else if (instr.includes('bedtime') || instr.includes('night')) timingCat = 'bedtime';
              else if (instr.includes('after')) timingCat = 'after_breakfast';
              else if (instr.includes('before')) timingCat = 'before_breakfast';

              list.push({
                id: `rx-${rx._id || rx.id}-${idx}`,
                name: m.name,
                dosage: m.dosage,
                instruction: m.instructions || m.frequency || 'As advised',
                timingCategory: timingCat,
                type: 'prescribed',
                category: 'Doctor Prescribed (Rx)',
                doctorName: rx.doctorId?.name ? `Dr. ${rx.doctorId.name}` : 'Attending Physician',
                isCustom: false,
                remindersEnabled: true,
              });
            });
          });
          setPrescriptions(list);
        } else {
          setPrescriptions([]);
        }
      })
      .catch((err) => console.warn('Prescriptions fetch note:', err));
  }, [token, user?.role]);

  // Combined Active Medications: Doctor Prescriptions + Non-Prescribed (OTC / Supplements)
  const activeMeds = useMemo(() => {
    return [...prescriptions, ...nonPrescribedMeds];
  }, [prescriptions, nonPrescribedMeds]);

  // 9. Follow-up reminders from completed consultations with dynamic countdown & auto-clear when booked
  const [followUpReminders, setFollowUpReminders] = useState([]);
  useEffect(() => {
    if (!token || user?.role !== 'patient') return;
    fetch('http://localhost:5000/api/appointments/patient', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        const allAppointments = data?.appointments || [];
        const completed = allAppointments.filter((a) => a.status === 'Completed');
        if (completed.length > 0) {
          const reminders = [];
          const now = new Date();
          now.setHours(0, 0, 0, 0);

          for (const apt of completed.slice(0, 5)) {
            const reminderId = `followup-${apt.id}`;

            // Check if patient already dismissed/deleted this follow-up
            if (dismissedFollowUps.includes(reminderId)) {
              continue;
            }

            // AUTO-CLEAR: Check if the patient has ALREADY booked another appointment with this doctor
            // that is scheduled on or after this completed consultation date
            const hasFollowUpBooked = allAppointments.some((other) => {
              if (other.id === apt.id) return false;
              if (other.status === 'Cancelled') return false;
              const sameDoctor =
                String(other.doctorId) === String(apt.doctorId) ||
                (other.doctorName && other.doctorName === apt.doctorName);
              const onOrAfter = other.date >= apt.date;
              return sameDoctor && onOrAfter;
            });

            if (hasFollowUpBooked) {
              // The follow up booking has been done! Auto-clear this notification
              continue;
            }

            try {
              const cRes = await fetch(`http://localhost:5000/api/consultations/appointment/${apt.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              if (cRes.ok) {
                const cData = await cRes.json();
                const cDate = new Date(cData.consultation?.consultationDate || apt.date);

                // Determine follow-up days from doctor notes or standard 14-day cycle
                let followUpDays = 14;
                const notesText = (cData.consultation?.notes || '').toLowerCase();
                const matchDays = notesText.match(/(\d+)\s*(days?|weeks?)/);
                if (matchDays) {
                  const val = parseInt(matchDays[1], 10);
                  if (matchDays[2].startsWith('week')) {
                    followUpDays = val * 7;
                  } else if (val > 0 && val <= 90) {
                    followUpDays = val;
                  }
                }

                const followUpDate = new Date(cDate);
                followUpDate.setDate(cDate.getDate() + followUpDays);
                followUpDate.setHours(0, 0, 0, 0);

                const diffTime = followUpDate.getTime() - now.getTime();
                const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                let countdownStatus = 'due_soon';
                let countdownLabel = `${daysRemaining} days left`;
                if (daysRemaining > 1) {
                  countdownLabel = `Due in ${daysRemaining} days`;
                } else if (daysRemaining === 1) {
                  countdownStatus = 'due_tomorrow';
                  countdownLabel = 'Due Tomorrow';
                } else if (daysRemaining === 0) {
                  countdownStatus = 'due_today';
                  countdownLabel = 'Due Today!';
                } else {
                  countdownStatus = 'overdue';
                  countdownLabel = `Overdue by ${Math.abs(daysRemaining)} days`;
                }

                reminders.push({
                  id: reminderId,
                  appointmentId: apt.id,
                  doctorId: apt.doctorId,
                  doctorName: apt.doctorName || 'Attending Physician',
                  specialization: apt.specialization || 'Specialist',
                  consultDate: apt.date,
                  diagnosis: cData.consultation?.diagnosis,
                  doctorNotes: cData.consultation?.notes,
                  followUpDate: followUpDate.toISOString().slice(0, 10),
                  daysRemaining,
                  countdownStatus,
                  countdownLabel,
                  followUpDisplay: followUpDate.toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  }),
                });
              }
            } catch {
              // Ignore single fetch failure
            }
          }
          setFollowUpReminders(reminders);
        } else {
          setFollowUpReminders([]);
        }
      })
      .catch(() => {});
  }, [token, user?.role, dismissedFollowUps]);

  // 10. Compute schedule relative to meal times & current time
  const computedSchedule = useMemo(() => {
    return activeMeds.map((med) => {
      let reminderTime24 = '08:00';
      let offsetLabel = '';

      switch (med.timingCategory) {
        case 'before_breakfast':
          reminderTime24 = addMinutesToTime(mealTimes.breakfast, -10);
          offsetLabel = `10 mins before Breakfast (${formatTime12h(mealTimes.breakfast)})`;
          break;
        case 'after_breakfast':
          reminderTime24 = addMinutesToTime(mealTimes.breakfast, 30);
          offsetLabel = `30 mins after Breakfast (${formatTime12h(mealTimes.breakfast)})`;
          break;
        case 'before_lunch':
          reminderTime24 = addMinutesToTime(mealTimes.lunch, -10);
          offsetLabel = `10 mins before Lunch (${formatTime12h(mealTimes.lunch)})`;
          break;
        case 'after_lunch':
          reminderTime24 = addMinutesToTime(mealTimes.lunch, 30);
          offsetLabel = `30 mins after Lunch (${formatTime12h(mealTimes.lunch)})`;
          break;
        case 'before_dinner':
          reminderTime24 = addMinutesToTime(mealTimes.dinner, -10);
          offsetLabel = `10 mins before Dinner (${formatTime12h(mealTimes.dinner)})`;
          break;
        case 'after_dinner':
          reminderTime24 = addMinutesToTime(mealTimes.dinner, 30);
          offsetLabel = `30 mins after Dinner (${formatTime12h(mealTimes.dinner)})`;
          break;
        case 'bedtime':
          reminderTime24 = mealTimes.bedtime;
          offsetLabel = `At Bedtime (${formatTime12h(mealTimes.bedtime)})`;
          break;
        default:
          reminderTime24 = addMinutesToTime(mealTimes.breakfast, 30);
          offsetLabel = `Morning Routine (${formatTime12h(mealTimes.breakfast)})`;
      }

      const [remH, remM] = reminderTime24.split(':').map(Number);
      const remTotalMinutes = remH * 60 + remM;
      const curTotalMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
      const diffMinutes = remTotalMinutes - curTotalMinutes;

      const takenInfo = takenDoses[med.id];
      const isTaken = Boolean(takenInfo);
      const remindersEnabled = reminderToggles[med.id] !== undefined ? reminderToggles[med.id] : true;

      const isDueNow = remindersEnabled && !isTaken && Math.abs(diffMinutes) <= 20;
      const isUpcoming = !isTaken && diffMinutes > 20;
      const isOverdue = !isTaken && diffMinutes < -20;

      return {
        ...med,
        remindersEnabled,
        reminderTime24,
        reminderDisplay: formatTime12h(reminderTime24),
        offsetLabel,
        isTaken,
        takenAt: typeof takenInfo === 'object' ? takenInfo.timeTaken : takenInfo,
        isDueNow,
        isUpcoming,
        isOverdue,
        diffMinutes,
      };
    });
  }, [activeMeds, mealTimes, currentTime, takenDoses, reminderToggles]);

  // 11. Weekly Tracker Computation (Past 7 days up to today)
  const weeklyAdherence = useMemo(() => {
    const days = [];
    const today = new Date();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const isToday = i === 0;

      let takenForDay = 0;
      if (isToday) {
        takenForDay = Object.keys(takenDoses).length;
      } else {
        try {
          const pastDoses = localStorage.getItem(`healthcare_taken_doses_${userId}_${dateKey}`);
          if (pastDoses) {
            takenForDay = Object.keys(JSON.parse(pastDoses)).length;
          }
        } catch {
          takenForDay = 0;
        }
      }

      const totalExpected = activeMeds.length || 1;
      const percent = Math.min(100, Math.round((takenForDay / totalExpected) * 100));

      let status = 'none';
      if (percent >= 100) status = 'completed';
      else if (percent > 0) status = 'partial';
      else if (!isToday) status = 'missed';

      days.push({
        dateKey,
        dayName: dayNames[d.getDay()],
        dayNumber: d.getDate(),
        isToday,
        taken: takenForDay,
        total: totalExpected,
        percent,
        status,
      });
    }
    return days;
  }, [userId, takenDoses, activeMeds.length]);

  // 12. Play sound / push notification when due
  const alertedDosesRef = useRef(new Set());
  useEffect(() => {
    const dueItems = computedSchedule.filter((item) => item.isDueNow && item.remindersEnabled);
    dueItems.forEach((item) => {
      if (!alertedDosesRef.current.has(item.id)) {
        alertedDosesRef.current.add(item.id);
        playAlarmChime();
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('⏰ Medication Reminder', {
            body: `Time to take ${item.name} (${item.dosage}) - ${item.offsetLabel}`,
            icon: '/favicon.ico',
          });
        }
      }
    });
  }, [computedSchedule]);

  // 13. Mark as Taken Handler (Saves locally & persists to MongoDB adherencelogs & progresslogs)
  const markAsTaken = useCallback((id) => {
    const now = new Date();
    const timeTaken = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const targetMed = activeMeds.find((m) => m.id === id) || { name: 'Prescribed Medicine', dosage: '1 Dose', timingCategory: 'morning' };

    const doseRecord = {
      id,
      medName: targetMed.name,
      dosage: targetMed.dosage,
      date: todayDateStr,
      timeTaken,
      timestamp: now.toISOString(),
      status: 'taken',
    };

    setTakenDoses((prev) => {
      const updated = { ...prev, [id]: doseRecord };
      try {
        localStorage.setItem(`healthcare_taken_doses_${userId}_${todayDateStr}`, JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage error:', e);
      }
      return updated;
    });

    setAdherenceHistory((prev) => {
      const updated = [doseRecord, ...prev];
      try {
        localStorage.setItem(`healthcare_adherence_log_${userId}`, JSON.stringify(updated.slice(0, 100)));
      } catch (e) {
        console.warn('Storage error:', e);
      }
      return updated;
    });

    // Persist to MongoDB adherencelogs collection
    if (token && user?.role === 'patient') {
      fetch('http://localhost:5000/api/adherence/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          medicineName: targetMed.name,
          dosage: targetMed.dosage,
          timingCategory: targetMed.timingCategory || 'routine',
          scheduledTime: now.toISOString(),
          takenTime: now.toISOString(),
          status: 'taken',
          totalDoses: activeMeds.length,
          takenCount: Object.keys(takenDoses).length + 1,
        }),
      }).catch((err) => console.warn('Adherence log sync note:', err));
    }

    playAlarmChime();
  }, [activeMeds, todayDateStr, userId, token, user?.role, takenDoses]);

  // 14. Adherence calculations
  const totalDoses = computedSchedule.length;
  const takenCount = computedSchedule.filter((d) => d.isTaken).length;
  const adherencePct = totalDoses > 0 ? Math.round((takenCount / totalDoses) * 100) : 0;
  const dueCount = computedSchedule.filter((d) => !d.isTaken && (d.isDueNow || d.isOverdue)).length;

  // Header notification count ONLY reflects follow-up reminders
  const unreadCount = followUpReminders.length;

  return (
    <MedicationContext.Provider
      value={{
        mealTimes,
        setMealTimes,
        activeMeds,
        computedSchedule,
        takenDoses,
        adherenceHistory,
        weeklyAdherence,
        markAsTaken,
        addPersonalMedication,
        deletePersonalMedication,
        toggleMedicationReminder,
        dismissFollowUpReminder,
        totalDoses,
        takenCount,
        adherencePct,
        dueCount,
        unreadCount,
        followUpReminders,
        playAlarmChime,
      }}
    >
      {children}
    </MedicationContext.Provider>
  );
}

export function useMedication() {
  const context = useContext(MedicationContext);
  if (!context) {
    throw new Error('useMedication must be used within a MedicationProvider');
  }
  return context;
}
