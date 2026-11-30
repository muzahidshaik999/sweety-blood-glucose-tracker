const STAT_STYLES = {
  neutral: 'report-stat-neutral',
  high: 'report-stat-high',
  low: 'report-stat-low',
  average: 'report-stat-average',
};

export default function ReportSummary({ title, stats, dateRange }) {
  const items = [
    { label: 'Readings', value: stats.count, tone: 'neutral', unit: '' },
    { label: 'Highest', value: stats.highest ?? '—', tone: 'high', unit: stats.highest === null ? '' : 'mg/dL' },
    { label: 'Lowest', value: stats.lowest ?? '—', tone: 'low', unit: stats.lowest === null ? '' : 'mg/dL' },
    { label: 'Average', value: stats.average ?? '—', tone: 'average', unit: stats.average === null ? '' : 'mg/dL' },
  ];

  return (
    <section className="report-summary-card">
      <div className="report-summary-heading">
        <span className="report-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 19V5M4 19h17M7 15l4-4 3 2 5-7" /></svg>
        </span>
        <div><h2>{title}</h2><p>{dateRange}</p></div>
      </div>
      {stats.count > 0 ? (
        <div className="report-stat-grid">
          {items.map((item) => (
            <div className={`report-stat ${STAT_STYLES[item.tone]}`} key={item.label}>
              <span className="report-stat-label">{item.label}</span>
              <strong>{item.value}</strong>
              {item.unit && <span className="report-stat-unit">{item.unit}</span>}
            </div>
          ))}
        </div>
      ) : (
        <div className="report-summary-empty">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>
          <p>No readings found for this date range.</p>
        </div>
      )}
    </section>
  );
}
