const statusConfig = {
  Pending: { className: 'status-booked', label: 'Pending' },
  Confirmed: { className: 'status-confirmed', label: 'Confirmed' },
  Completed: { className: 'status-completed', label: 'Completed' },
  Cancelled: { className: 'status-cancelled', label: 'Cancelled' },
};

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.Pending;
  return <span className={`status-badge ${config.className}`}>{config.label}</span>;
}
