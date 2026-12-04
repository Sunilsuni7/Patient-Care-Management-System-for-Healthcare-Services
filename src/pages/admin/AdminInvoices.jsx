import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const SAMPLE_INVOICES = [
  {
    id: 'INV-4091',
    appointmentId: 'APT-1001',
    patientName: 'Jane Cooper',
    doctorName: 'Dr. Sarah Mitchell',
    specialization: 'Cardiology',
    consultationType: 'Video',
    date: '2026-10-05',
    amount: 500,
    tax: 45,
    total: 545,
    status: 'Paid',
    paymentMethod: 'UPI / Online Card',
  },
  {
    id: 'INV-4092',
    appointmentId: 'APT-1002',
    patientName: 'Robert Fox',
    doctorName: 'Dr. Rahul Sharma',
    specialization: 'Neurology',
    consultationType: 'In-Person',
    date: '2026-10-05',
    amount: 500,
    tax: 45,
    total: 545,
    status: 'Paid',
    paymentMethod: 'Cash at Clinic Desk',
  },
  {
    id: 'INV-4093',
    appointmentId: 'APT-1003',
    patientName: 'Esther Howard',
    doctorName: 'Dr. Priya Patel',
    specialization: 'General Medicine',
    consultationType: 'Video',
    date: '2026-10-04',
    amount: 500,
    tax: 45,
    total: 545,
    status: 'Paid',
    paymentMethod: 'Net Banking',
  },
  {
    id: 'INV-4094',
    appointmentId: 'APT-1004',
    patientName: 'Cody Fisher',
    doctorName: 'Dr. Amit Patel',
    specialization: 'Gastroenterology',
    consultationType: 'In-Person',
    date: '2026-10-04',
    amount: 500,
    tax: 45,
    total: 545,
    status: 'Paid',
    paymentMethod: 'Debit Card',
  },
];

export default function AdminInvoices() {
  const [invoices, setInvoices] = useState(SAMPLE_INVOICES);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  useEffect(() => {
    const token = localStorage.getItem('healthcare_token');
    fetch('http://localhost:5000/api/admin/appointments', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.appointments && data.appointments.length > 0) {
          const generated = data.appointments.map((apt, idx) => ({
            id: `INV-${5000 + idx}`,
            appointmentId: apt.id || `APT-${idx + 1}`,
            patientName: apt.patientName || 'Registered Patient',
            doctorName: apt.doctorName || 'Attending Physician',
            specialization: apt.specialization || 'Clinical Medicine',
            consultationType: apt.consultationType || 'In-Person',
            date: apt.date || '2026-10-05',
            amount: 500,
            tax: 45,
            total: 545,
            status: apt.status === 'Completed' || apt.status === 'Confirmed' ? 'Paid' : 'Pending',
            paymentMethod: apt.consultationType === 'Video' ? 'Online Payment Gateway' : 'Clinic Desk Counter',
          }));
          setInvoices(generated);
        }
      })
      .catch((err) => console.warn('Invoices fetch note:', err));
  }, []);

  const filteredInvoices = invoices.filter((inv) => {
    const matchSearch =
      inv.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.doctorName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchType = filterType === 'ALL' || inv.consultationType === filterType;
    return matchSearch && matchType;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="admin-invoices-page container">
      <div className="no-print admin-invoices-header">
        <div>
          <span className="admin-eyebrow">🛡️ Admin Portal</span>
          <h1>Billing & Automated Invoices</h1>
          <p className="admin-subtitle">
            Manage consultation receipts, mode of payment, tax breakdowns, and printable PDF invoices
          </p>
        </div>
        <Link to="/admin/dashboard" className="btn btn-secondary">
          Back to Admin Dashboard
        </Link>
      </div>

      {/* Filters and search */}
      <div className="no-print invoice-filters-bar">
        <input
          type="text"
          className="invoice-search-input"
          placeholder="🔍 Search by Patient, Doctor or Invoice ID (e.g. INV-4091)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="invoice-type-filters">
          <button
            type="button"
            className={`btn btn-sm ${filterType === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterType('ALL')}
          >
            All Invoices
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filterType === 'Video' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterType('Video')}
          >
            📹 Video Consultations
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filterType === 'In-Person' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterType('In-Person')}
          >
            🏥 In-Person Visits
          </button>
        </div>
      </div>

      {/* Invoice Table */}
      <div className="no-print invoices-table-card">
        <table className="admin-invoices-table">
          <thead>
            <tr>
              <th>Invoice ID</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Consultation Type</th>
              <th>Date</th>
              <th>Total (INR)</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvoices.map((inv) => (
              <tr key={inv.id}>
                <td><strong>{inv.id}</strong></td>
                <td>{inv.patientName}</td>
                <td>{inv.doctorName}</td>
                <td>
                  <span className={`mode-badge ${inv.consultationType === 'Video' ? 'online' : 'offline'}`}>
                    {inv.consultationType === 'Video' ? '📹 Video' : '🏥 In-Person'}
                  </span>
                </td>
                <td>{inv.date}</td>
                <td><strong>₹{inv.total}</strong></td>
                <td>
                  <span className={`status-badge ${inv.status === 'Paid' ? 'status-completed' : 'status-pending'}`}>
                    {inv.status}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setSelectedInvoice(inv)}
                  >
                    📄 View Receipt
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Invoice Receipt Modal / Printable Section */}
      {selectedInvoice && (
        <div className="invoice-modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="invoice-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="no-print invoice-modal-top">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePrint}
              >
                🖨️ Print / Download PDF
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedInvoice(null)}
              >
                ✕ Close
              </button>
            </div>

            <div id="printable-receipt" className="official-invoice-sheet">
              <div className="receipt-header">
                <div>
                  <h1 className="receipt-logo">HealthCare<span className="accent">Pro</span></h1>
                  <p className="hospital-sub">Super Specialty Healthcare & Research Center</p>
                  <p className="hospital-addr">123 Health Avenue, Medical City | Phone: +91 1800-456-7890</p>
                </div>
                <div className="receipt-meta-box">
                  <h2 className="receipt-title">TAX INVOICE</h2>
                  <p><strong>Invoice No:</strong> {selectedInvoice.id}</p>
                  <p><strong>Date:</strong> {selectedInvoice.date}</p>
                  <p><strong>Appointment:</strong> #{selectedInvoice.appointmentId}</p>
                  <span className="receipt-paid-stamp">PAID</span>
                </div>
              </div>

              <div className="receipt-info-grid">
                <div className="receipt-party-box">
                  <span className="party-label">Billed To (Patient):</span>
                  <h4>{selectedInvoice.patientName}</h4>
                  <p>UHID: MED-{Math.floor(100000 + Math.random() * 900000)}</p>
                </div>
                <div className="receipt-party-box">
                  <span className="party-label">Consulting Physician:</span>
                  <h4>{selectedInvoice.doctorName}</h4>
                  <p>Department: {selectedInvoice.specialization}</p>
                  <p>Mode: <strong>{selectedInvoice.consultationType === 'Video' ? 'Online Telehealth Video' : 'In-Person Hospital Visit'}</strong></p>
                </div>
              </div>

              <table className="receipt-items-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service Description</th>
                    <th>Consultation Type</th>
                    <th>Amount (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1</td>
                    <td>Doctor Consultation Fee - {selectedInvoice.specialization}</td>
                    <td>{selectedInvoice.consultationType}</td>
                    <td>₹{selectedInvoice.amount.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>2</td>
                    <td>Healthcare Processing & Digital Record (GST 9%)</td>
                    <td>Standard</td>
                    <td>₹{selectedInvoice.tax.toFixed(2)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="3" className="total-label">Grand Total:</td>
                    <td className="total-amount">₹{selectedInvoice.total.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>

              <div className="receipt-footer-notes">
                <p><strong>Payment Mode:</strong> {selectedInvoice.paymentMethod}</p>
                <p>This is a computer-generated tax invoice. No physical signature is required.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
