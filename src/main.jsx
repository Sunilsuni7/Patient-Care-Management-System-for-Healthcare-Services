import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppointmentProvider } from './context/AppointmentContext';
import { MedicationProvider } from './context/MedicationContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppointmentProvider>
          <MedicationProvider>
            <App />
          </MedicationProvider>
        </AppointmentProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
