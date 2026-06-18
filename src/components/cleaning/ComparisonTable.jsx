import React from 'react';
import { PLANS } from '../../data/cleaningPlans';

const Check = () => (
  <svg className="cs-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-label="Yes">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const Dash = () => <span className="cs-dash" aria-label="No">—</span>;

const TableIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M3 15h18M9 3v18" />
  </svg>
);

const ROWS = [
  {
    label: 'Cleaning frequency',
    render: plan => <span className="cs-freq-pill">{plan.frequency}</span>,
  },
  {
    label: 'Kitchen & bathrooms',
    render: () => <Check />,
  },
  {
    label: 'Vacuuming & mopping',
    render: () => <Check />,
  },
  {
    label: 'Deep buildup attention',
    render: plan => plan.features.deepBuildup ? <Check /> : <Dash />,
  },
  {
    label: 'Priority scheduling',
    render: plan => plan.features.priorityScheduling ? <Check /> : <Dash />,
  },
  {
    label: 'Flexible date',
    render: plan => plan.features.flexibleDate ? <Check /> : <Dash />,
  },
];

export default function ComparisonTable() {
  return (
    <>
      <div className="cs-section-title">
        <TableIcon />
        Plan comparison
      </div>
      <div className="cs-compare-wrapper" role="region" aria-label="Cleaning plan comparison">
        <table className="cs-compare-table">
          <thead>
            <tr>
              <th>Feature</th>
              {PLANS.map(p => <th key={p.id}>{p.title.replace(' plan', '').replace(' service', '')}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(row => (
              <tr key={row.label}>
                <td>{row.label}</td>
                {PLANS.map(plan => (
                  <td key={plan.id}>{row.render(plan)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
