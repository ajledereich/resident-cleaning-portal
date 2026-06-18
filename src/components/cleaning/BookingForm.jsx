import React, { useState, useEffect } from 'react';
import { PLANS, TIME_WINDOWS, BEDROOM_OPTIONS, BATHROOM_OPTIONS } from '../../data/cleaningPlans';
import { authFetch } from '../../context/AuthContext';

const CalendarPlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M8 2v4M16 2v4M3 10h18M12 14v6M9 17h6" />
  </svg>
);

const today = new Date().toISOString().split('T')[0];

const EMPTY_FORM = {
  serviceType: '',
  preferredDate: '',
  timeWindow: '',
  bedrooms: '2 bedrooms',
  bathrooms: '2 bathrooms',
  specialInstructions: '',
};

export default function BookingForm({ selectedPlanId, onConfirm }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selectedPlanId) setForm(f => ({ ...f, serviceType: selectedPlanId }));
  }, [selectedPlanId]);

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.serviceType)    e.serviceType = 'Please select a service type.';
    if (!form.preferredDate)  e.preferredDate = 'Please select a date.';
    if (!form.timeWindow)     e.timeWindow = 'Please select a time window.';
    return e;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);

    try {
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          confirmationNumber: `CLN-${Math.floor(100000 + Math.random() * 900000)}`,
        }),
      });
      const data = await res.json();
      onConfirm({ ...form, confirmationNumber: data.confirmationNumber });
      setForm(EMPTY_FORM);
    } catch {
      onConfirm({
        ...form,
        confirmationNumber: `CLN-${Math.floor(100000 + Math.random() * 900000)}`,
      });
      setForm(EMPTY_FORM);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (id, label, element, fullWidth = false) => (
    <div className={`cs-form-group${fullWidth ? ' full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {element}
      {errors[id] && <span style={{ fontSize: '0.75rem', color: '#dc2626' }}>{errors[id]}</span>}
    </div>
  );

  return (
    <>
      <div className="cs-section-title">
        <CalendarPlusIcon />
        Book your service
      </div>
      <div className="cs-booking-card">
        <form onSubmit={handleSubmit} noValidate>
          <div className="cs-form-grid">
            {field('serviceType', 'Service type',
              <select id="serviceType" value={form.serviceType} onChange={set('serviceType')}>
                <option value="">Select a plan…</option>
                {PLANS.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>,
              true
            )}
            {field('preferredDate', 'Preferred date',
              <input type="date" id="preferredDate" min={today} value={form.preferredDate} onChange={set('preferredDate')} />
            )}
            {field('timeWindow', 'Preferred time window',
              <select id="timeWindow" value={form.timeWindow} onChange={set('timeWindow')}>
                <option value="">Select window…</option>
                {TIME_WINDOWS.map(t => <option key={t}>{t}</option>)}
              </select>
            )}
            {field('bedrooms', 'Bedrooms',
              <select id="bedrooms" value={form.bedrooms} onChange={set('bedrooms')}>
                {BEDROOM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            )}
            {field('bathrooms', 'Bathrooms',
              <select id="bathrooms" value={form.bathrooms} onChange={set('bathrooms')}>
                {BATHROOM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            )}
            {field('specialInstructions', 'Special instructions (optional)',
              <textarea
                id="specialInstructions"
                value={form.specialInstructions}
                onChange={set('specialInstructions')}
                placeholder="e.g. pet-friendly products only, focus on kitchen, access code…"
              />,
              true
            )}
          </div>
          <button type="submit" className="cs-submit-btn" disabled={submitting}>
            {submitting ? 'Confirming…' : 'Confirm booking'}
          </button>
        </form>
      </div>
    </>
  );
}
