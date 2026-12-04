import { Routes, Route } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

import Home from './pages/Home';
import PatientLogin from './pages/patient/PatientLogin';
import PatientRegister from './pages/patient/PatientRegister';
import PatientDashboard from './pages/patient/PatientDashboard';
import DoctorList from './pages/patient/DoctorList';
import DoctorDetails from './pages/patient/DoctorDetails';
import BookAppointment from './pages/patient/BookAppointment';
import AppointmentConfirmation from './pages/patient/AppointmentConfirmation';
import MyAppointments from './pages/patient/MyAppointments';
import PatientConsultationView from './pages/patient/PatientConsultationView';
import PatientPrescriptions from './pages/patient/PatientPrescriptions';
import DoctorLogin from './pages/doctor/DoctorLogin';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAddDoctor from './pages/admin/AdminAddDoctor';
import DoctorConsultation from './pages/doctor/DoctorConsultation';
import VideoRoom from './pages/shared/VideoRoom';
import AdminInvoices from './pages/admin/AdminInvoices';

export default function App() {
  return (
    <div className="app">
      <Header />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />

          {/* Patient Routes */}
          <Route path="/patient/login" element={<PatientLogin />} />
          <Route path="/patient/register" element={<PatientRegister />} />
          <Route
            path="/patient/dashboard"
            element={
              <ProtectedRoute role="patient">
                <PatientDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/doctors" element={<DoctorList />} />
          <Route path="/doctors/:id" element={<DoctorDetails />} />
          <Route
            path="/doctors/:id/book"
            element={
              <ProtectedRoute role="patient">
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/appointment-confirmation"
            element={
              <ProtectedRoute role="patient">
                <AppointmentConfirmation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/appointments"
            element={
              <ProtectedRoute role="patient">
                <MyAppointments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/prescriptions"
            element={
              <ProtectedRoute role="patient">
                <PatientPrescriptions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/consultation/:appointmentId"
            element={
              <ProtectedRoute role="patient">
                <PatientConsultationView />
              </ProtectedRoute>
            }
          />

          {/* Doctor Routes */}
          <Route path="/doctor/login" element={<DoctorLogin />} />
          <Route
            path="/doctor/dashboard"
            element={
              <ProtectedRoute role="doctor">
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/appointments"
            element={
              <ProtectedRoute role="doctor">
                <DoctorAppointments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/consultation/:appointmentId"
            element={
              <ProtectedRoute role="doctor">
                <DoctorConsultation />
              </ProtectedRoute>
            }
          />

          {/* Shared Telehealth Video Consultation Route */}
          <Route
            path="/video-consultation/:appointmentId"
            element={
              <ProtectedRoute>
                <VideoRoom />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-doctor"
            element={
              <ProtectedRoute role="admin">
                <AdminAddDoctor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/invoices"
            element={
              <ProtectedRoute role="admin">
                <AdminInvoices />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
