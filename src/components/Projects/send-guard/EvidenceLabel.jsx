const labels = {
  gias: 'GIAS record', school: 'School reported', missing: 'Not recorded',
  pending: 'Review pending', caution: 'Check details',
};

export function EvidenceIcon({ kind = 'info' }) {
  const shapes = {
    gias: <><path d="m3 9 9-6 9 6M4 10h16M5 20h14M7 10v10m5-10v10m5-10v10" /></>,
    school: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M7 6.5h.01M10 6.5h.01M8 13h8M8 16h5" /></>,
    missing: <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
    pending: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    caution: <><path d="m12 3 10 18H2L12 3Z" /><path d="M12 9v5m0 3h.01" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10h.01" /></>,
  };
  return <svg className="sg-evidence-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes[kind] || shapes.info}</svg>;
}

export default function EvidenceLabel({ kind, children }) {
  return <span className={`sg-state sg-state--${kind}`}><EvidenceIcon kind={kind} /><span>{children || labels[kind]}</span></span>;
}
