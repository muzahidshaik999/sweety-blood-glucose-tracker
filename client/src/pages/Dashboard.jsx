import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import DashboardSidebar from '../components/DashboardSidebar';
import { readingsAPI } from '../services/api';
import './Dashboard.css';

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function displayDate(dateKey, options = { month: 'short', day: 'numeric' }) {
  const date = new Date(`${dateKey.slice(0, 10)}T12:00:00`);
  return date.toLocaleDateString('en-US', options);
}

function DashboardIcon({ type }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></>,
    reports: <><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    pulse: <path d="M3 12h4l3-8 5 16 3-8h3"/>,
    chart: <><path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-7"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function MetricCard({ title, value, detail, icon, tone }) {
  return (
    <article className="dashboard-metric-card">
      <div className={`metric-icon metric-icon-${tone}`}><DashboardIcon type={icon} /></div>
      <div className="metric-copy">
        <p>{title}</p>
        <strong>{value}</strong>
        <span>{detail}</span>
      </div>
    </article>
  );
}

function TrendCard({ readings, endDate }) {
  const chartData = useMemo(() => {
    const end = new Date(`${endDate}T12:00:00`);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(end);
      date.setDate(end.getDate() - (6 - index));
      const key = localDateKey(date);
      const dayReadings = readings.filter((reading) => reading.reading_date.slice(0, 10) === key);
      const average = dayReadings.length
        ? Math.round(dayReadings.reduce((sum, reading) => sum + Number(reading.value), 0) / dayReadings.length)
        : null;
      return { date: key, day: date.toLocaleDateString('en-US', { weekday: 'short' }), average, count: dayReadings.length };
    });
    return days;
  }, [readings, endDate]);

  const hasData = chartData.some((day) => day.average !== null);
  const values = chartData.map((day) => day.average).filter(Number.isFinite);
  const domain = values.length ? [Math.max(40, Math.min(...values) - 25), Math.max(...values) + 25] : [40, 200];

  return (
    <section className="dashboard-panel dashboard-trend-panel">
      <div className="dashboard-panel-heading">
        <div>
          <h2>Blood glucose trends</h2>
          <p>Daily average over the last 7 days</p>
        </div>
        <span className="trend-key"><i /> Daily average</span>
      </div>
      {hasData ? (
        <div className="trend-chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#ece8ed" strokeDasharray="4 5" vertical={false} />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8b7d87', fontSize: 12 }} dy={9} />
              <YAxis domain={domain} axisLine={false} tickLine={false} tick={{ fill: '#a2939c', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ border: '1px solid #eee5ea', borderRadius: 12, boxShadow: '0 8px 24px rgba(55,24,42,.12)' }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.date ? displayDate(payload[0].payload.date, { weekday: 'long', month: 'short', day: 'numeric' }) : ''}
                formatter={(value, _name, item) => [`${value} mg/dL · ${item.payload.count} ${item.payload.count === 1 ? 'reading' : 'readings'}`, 'Average']}
              />
              <Line dataKey="average" type="monotone" stroke="#a4144a" strokeWidth={3} connectNulls dot={{ r: 4, fill: '#fff', stroke: '#a4144a', strokeWidth: 2.5 }} activeDot={{ r: 6, fill: '#a4144a', stroke: '#fff', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="trend-empty"><span><DashboardIcon type="chart" /></span><strong>No readings in this period</strong><p>Log a reading to start building your trend.</p></div>
      )}
      <div className="trend-footnote">{displayDate(chartData[0].date)} – {displayDate(chartData[6].date)} · mg/dL</div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [readingsVersion, setReadingsVersion] = useState(0);
  const [allReadings, setAllReadings] = useState([]);
  const [readingsLoading, setReadingsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const chartEndDate = selectedDate || localDateKey(new Date());

  useEffect(() => {
    let cancelled = false;
    const loadReadings = async () => {
      setReadingsLoading(true);
      try {
        let page = 1;
        let results = [];
        let hasNext = true;
        while (hasNext) {
          const response = await readingsAPI.getAll({ page, limit: 100 });
          results = results.concat(response.data.readings || []);
          hasNext = Boolean(response.data.pagination?.hasNext);
          page += 1;
        }
        if (!cancelled) setAllReadings(results);
      } catch (error) {
        console.error('Failed to load dashboard summaries:', error);
      } finally {
        if (!cancelled) setReadingsLoading(false);
      }
    };
    loadReadings();
    return () => { cancelled = true; };
  }, [readingsVersion]);

  const handleAddReading = () => { setEditingReading(null); setShowForm(true); };
  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingReading(null);
    setReadingsVersion((version) => version + 1);
  };
  const handleFormCancel = () => { setShowForm(false); setEditingReading(null); };

  const latest = allReadings[0];
  const sevenDayAverage = useMemo(() => {
    const end = new Date(`${chartEndDate}T12:00:00`);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const recent = allReadings.filter((reading) => {
      const date = new Date(`${reading.reading_date.slice(0, 10)}T12:00:00`);
      return date >= start && date <= end;
    });
    if (!recent.length) return null;
    return Math.round(recent.reduce((sum, reading) => sum + Number(reading.value), 0) / recent.length);
  }, [allReadings, chartEndDate]);

  return (
    <div className="dashboard-app-shell">
      <DashboardSidebar />

      <div className="dashboard-main-column">
        <header className="dashboard-topbar">
          <button className="dashboard-primary-button" type="button" onClick={handleAddReading}><DashboardIcon type="plus" /><span>Log a reading</span></button>
          <label className="dashboard-search"><DashboardIcon type="search" /><input aria-label="Search readings" placeholder="Search readings" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} /></label>
          <label className="dashboard-date-control"><DashboardIcon type="calendar" /><input aria-label="Filter readings by date" type="date" value={selectedDate} max={localDateKey(new Date())} onChange={(event) => setSelectedDate(event.target.value)} /></label>
          <div className="dashboard-profile"><span className="dashboard-avatar">{(user?.name || 'S').trim().charAt(0).toUpperCase()}</span><strong>{user?.name || 'Your account'}</strong></div>
        </header>

        <main className="dashboard-content">
          <div className="dashboard-welcome">
            <div>
              <p className="dashboard-eyebrow">YOUR HEALTH, AT A GLANCE</p>
              <h1>Welcome back{user?.name ? `, ${user.name}` : ''}</h1>
              <p className="dashboard-subtitle">Keep track of your blood glucose readings and daily patterns.</p>
            </div>
            <button className="dashboard-welcome-action" type="button" onClick={handleAddReading}>
              <DashboardIcon type="plus" />
              <span>Log a reading</span>
            </button>
          </div>

          {showForm && (
            <section className="dashboard-form-panel" aria-label={editingReading ? 'Edit reading' : 'Log a reading'}>
              <div className="dashboard-form-heading"><div><h2>{editingReading ? 'Edit reading' : 'Log a reading'}</h2><p>Add a new glucose reading to your history.</p></div><button type="button" onClick={handleFormCancel} aria-label="Close form">×</button></div>
              <ReadingForm initialData={editingReading} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
            </section>
          )}

          <section className="dashboard-metrics" aria-label="Glucose summary">
            <MetricCard title="Latest reading" value={latest ? `${latest.value} mg/dL` : '—'} detail={latest ? `${latest.time_slot} · ${displayDate(latest.reading_date)}` : 'No readings logged yet'} icon="pulse" tone="rose" />
            <MetricCard title="7-day average" value={sevenDayAverage === null ? '—' : `${sevenDayAverage} mg/dL`} detail={sevenDayAverage === null ? 'No readings in this period' : 'Based on your recent readings'} icon="chart" tone="plum" />
            <MetricCard title="Total readings" value={readingsLoading ? '…' : allReadings.length.toLocaleString()} detail="Across your history" icon="list" tone="peach" />
          </section>

          <div className="dashboard-lower-grid">
            <TrendCard readings={allReadings} endDate={chartEndDate} />
            <ReadingList key={readingsVersion} compact selectedDate={selectedDate || null} onDateChange={(date) => setSelectedDate(date || '')} searchQuery={searchQuery} />
          </div>
          <footer className="dashboard-footer">Your readings are personal health information. Keep tracking at your own pace.</footer>
        </main>
      </div>
    </div>
  );
}
