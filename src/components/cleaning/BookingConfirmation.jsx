import React from 'react';
import { PLANS } from '../../data/cleaningPlans';

const CheckCircleIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
);

function formatDate(isoDate) {
  if (!isoDate) return '';
  return new Date(isoDate + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

export default function BookingConfirmation({ booking, onReset }) {
  const plan = PLANS.find(p => p.id === booking.serviceType);

  const rows = [
    ['Service', plan?.title ?? booking.serviceType],
    ['Date', formatDate(booking.preferredDate)],
    ['Time window', booking.timeWindow],
    ['Unit size', `${booking.bedrooms}, ${booking.bathrooms}`],
    ...(booking.specialInstructions
      ? [['Notes', booking.specialInstructions.substring(0, 60) + (booking.specialInstructions.length > 60 ? '…' : '')]]
      : []),
    ['Confirmation #', booking.confirmationNumber],
  ];

  return (
    <div className="cs-confirm-card" role="region" aria-label="Booking confirmation">
      <div className="cs-confirm-icon">
        <CheckCircleIcon />
      </div>
      <h2>Booking confirmed</h2>
      <p>
        Your cleaning service has been scheduled. A confirmation will be sent to your registered email address.
      </p>
      <div className="cs-confirm-details">
        {rows.map(([label, value]) => (
          <div className="cs-confirm-row" key={label}>
            <span>{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      <button className="cs-new-booking-btn" onClick={onReset}>
        Book another service
      </button>
    </div>
  );
}
