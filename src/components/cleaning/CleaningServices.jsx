import React, { useState, useRef } from 'react';
import PlanCard from './PlanCard';
import ComparisonTable from './ComparisonTable';
import BookingForm from './BookingForm';
import BookingConfirmation from './BookingConfirmation';
import { PLANS } from '../../data/cleaningPlans';
import './CleaningServices.css';

export default function CleaningServices() {
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const bookingRef = useRef(null);

  const handleSelectPlan = planId => {
    setSelectedPlanId(planId);
    setConfirmedBooking(null);
    setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  const handleConfirm = booking => {
    setConfirmedBooking(booking);
    setSelectedPlanId(null);
    setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  const handleReset = () => {
    setConfirmedBooking(null);
    setSelectedPlanId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="cs-page">
      <header className="cs-header">
        <h1>Residential cleaning services</h1>
        <p>
          Choose the cleaning plan that best fits your lifestyle.
          Schedule recurring cleanings or book a one-time service.
        </p>
        <div className="cs-gold-line" />
      </header>

      <section aria-label="Service plans">
        <div className="cs-plans-grid">
          {PLANS.map(plan => (
            <PlanCard
              key={plan.id}
              plan={plan}
              selected={selectedPlanId === plan.id}
              onSelect={handleSelectPlan}
            />
          ))}
        </div>
      </section>

      <section aria-label="Plan comparison">
        <ComparisonTable />
      </section>

      <section ref={bookingRef} aria-label="Booking">
        {confirmedBooking ? (
          <BookingConfirmation booking={confirmedBooking} onReset={handleReset} />
        ) : (
          <BookingForm selectedPlanId={selectedPlanId} onConfirm={handleConfirm} />
        )}
      </section>
    </main>
  );
}
