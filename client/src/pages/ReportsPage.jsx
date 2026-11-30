import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardSidebar from '../components/DashboardSidebar';
import { reportsAPI, readingsAPI } from '../services/api';
import ReportSummary from '../components/ReportSummary';
import MonthlyChart from '../components/MonthlyChart';
import './Dashboard.css';

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(localDateKey(new Date()));
  const [reports, setReports] = useState(null);
  const [allReadings, setAllReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchReports = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await reportsAPI.get(selectedDate);
        if (!cancelled) setReports(response.data);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || 'Failed to load reports. Please try again.');
        console.error('Failed to load reports:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchReports();
    return () => { cancelled = true; };
  }, [selectedDate, retry]);

  useEffect(() => {
    let cancelled = false;
    const fetchAllReadings = async () => {
      try {
        let page = 1;
        let allData = [];
        let hasNext = true;
        while (hasNext) {
          const response = await readingsAPI.getAll({ page, limit: 100 });
          allData = [...allData, ...(response.data.readings || [])];
          hasNext = Boolean(response.data.pagination?.hasNext);
          page++;
        }
        if (!cancelled) setAllReadings(allData);
      } catch (err) {
        console.error('Failed to load readings for chart:', err);
      }
    };
    fetchAllReadings();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="dashboard-app-shell">
      <DashboardSidebar />
      <div className="dashboard-main-column">
        <header className="dashboard-topbar reports-topbar">
          <div className="reports-topbar-title"><strong>Reports</strong><span>Glucose summaries and trends</span></div>
          <label className="dashboard-date-control reports-date-control">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
            <input aria-label="Select report date" type="date" value={selectedDate} max={localDateKey(new Date())} onChange={(event) => event.target.value && setSelectedDate(event.target.value)} />
          </label>
          <div className="dashboard-profile"><span className="dashboard-avatar">{(user?.name || 'S').trim().charAt(0).toUpperCase()}</span><strong>{user?.name || 'Your account'}</strong></div>
        </header>

        <main className="dashboard-content reports-content">
          <div className="dashboard-welcome reports-welcome">
            <div>
              <p className="dashboard-eyebrow">YOUR HEALTH, AT A GLANCE</p>
              <h1>Glucose reports</h1>
              <p className="dashboard-subtitle">Review daily readings, monthly summaries, and your glucose trends.</p>
            </div>
            <span className="reports-selected-date">Selected date <strong>{new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong></span>
          </div>

          {error && <div className="reports-error" role="alert">{error}<button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div>}

          {loading && !reports ? (
            <div className="reports-loading"><span className="reports-spinner" /><p>Loading your reports…</p></div>
          ) : reports && (
            <>
              <section className="reports-summary-grid" aria-label="Glucose summary reports">
                <ReportSummary title="Daily report" stats={reports.daily} dateRange={reports.daily.dateRange} />
                <ReportSummary title="Month to date" stats={reports.monthToDate} dateRange={reports.monthToDate.dateRange} />
                <ReportSummary title="Previous month" stats={reports.monthly} dateRange={reports.monthly.dateRange} />
              </section>

              {reports.daily.count > 0 && (
                <section className="reports-daily-panel">
                  <div className="reports-daily-heading"><div><h2>Readings on this date</h2><p>{reports.daily.dateRange}</p></div><span>{reports.daily.count} {reports.daily.count === 1 ? 'reading' : 'readings'}</span></div>
                  <div className="overflow-x-auto">
                    <table className="reports-daily-table">
                      <thead><tr><th>Time slot</th><th>Glucose</th><th>Unit</th></tr></thead>
                      <tbody>{reports.daily.readings.map((reading, index) => <tr key={`${reading.time_slot}-${index}`}><td>{reading.time_slot}</td><td>{reading.value}</td><td>mg/dL</td></tr>)}</tbody>
                    </table>
                  </div>
                </section>
              )}

              <MonthlyChart readings={allReadings} selectedDate={selectedDate} />
            </>
          )}
          <footer className="dashboard-footer">Your readings are personal health information. Keep tracking at your own pace.</footer>
        </main>
      </div>
    </div>
  );
}
