import React from 'react';

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export default function PlanCard({ plan, selected, onSelect }) {
  const isGold = plan.featured;

  return (
    <div
      className={`cs-plan-card${isGold ? ' featured' : ''}${selected ? ' selected' : ''}`}
      onClick={() => onSelect(plan.id)}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onSelect(plan.id)}
      aria-pressed={selected}
    >
      {/* Card image */}
      <div className="cs-card-image-wrap">
        <img
          src={plan.image}
          alt={plan.imageAlt}
          className="cs-card-image"
          loading="eager"
        />
        {plan.badge && (
          <span className={`cs-badge cs-badge--${plan.badge.variant} cs-badge--overlay`}>
            {plan.badge.label}
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="cs-card-body">
        <div className="cs-plan-title">{plan.title}</div>
        <div className="cs-plan-desc">{plan.description}</div>

        <div className="cs-includes-label">{plan.includesLabel || 'Includes'}</div>
        <ul className="cs-plan-list">
          {plan.includes.map(item => (
            <li key={item}>
              <CheckIcon />
              {item}
            </li>
          ))}
        </ul>

        <button
          className={`cs-plan-btn${isGold ? ' cs-plan-btn--gold' : ''}`}
          onClick={e => { e.stopPropagation(); onSelect(plan.id); }}
        >
          {plan.buttonLabel}
        </button>
      </div>
    </div>
  );
}
