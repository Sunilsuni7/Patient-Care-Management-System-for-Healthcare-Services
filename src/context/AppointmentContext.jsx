import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';

const API_URL = 'http://localhost:5000/api';
const TOKEN_KEY = 'healthcare_token';

const AppointmentContext = createContext(null);

export function AppointmentProvider({ children }) {
  const { token, user } = useAuth();
  const [appointments, setAppointments] = useState([]);

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`, ...options.headers } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  };

  const refreshAppointments = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY) || !user || user.role === 'admin') {
      setAppointments([]);
      return;
    }
    const path = user.role === 'doctor' ? '/appointments/doctor' : '/appointments/patient';
    try {
      const data = await request(path);
      setAppointments(data.appointments);
    } catch (error) {
      setAppointments([]);
    }
  }, [user]);

  useEffect(() => { refreshAppointments(); }, [token, user, refreshAppointments]);

  const bookAppointment = async (appointmentData) => {
    const data = await request('/appointments', { method: 'POST', body: JSON.stringify({ ...appointmentData, notes: appointmentData.notes || appointmentData.symptoms }) });
    setAppointments((current) => [...current, data.appointment]);
    return data.appointment;
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    const data = await request(`/appointments/${appointmentId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setAppointments((current) => current.map((apt) => apt.id === appointmentId ? data.appointment : apt));
    return data.appointment;
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      return await updateAppointmentStatus(appointmentId, 'Cancelled');
    } catch (error) {
      return null;
    }
  };

  const getPatientAppointments = (patientId) => {
    return appointments;
  };

  const getDoctorAppointments = (doctorId) => {
    return appointments;
  };

  return (
    <AppointmentContext.Provider
      value={{
        appointments,
        refreshAppointments,
        bookAppointment,
        updateAppointmentStatus,
        cancelAppointment,
        getPatientAppointments,
        getDoctorAppointments,
      }}
    >
      {children}
    </AppointmentContext.Provider>
  );
}

export function useAppointments() {
  const context = useContext(AppointmentContext);
  if (!context) {
    throw new Error('useAppointments must be used within AppointmentProvider');
  }
  return context;
}
