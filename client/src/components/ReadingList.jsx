import { useState, useEffect } from 'react';
import { readingsAPI } from '../services/api';
import ReadingForm from './ReadingForm';

const TIME_SLOT_LABELS = {
  'Morning (fasting)': 'Morning (fasting)',
  'After breakfast': 'After breakfast',
  'After lunch': 'After lunch',
  'After dinner': 'After dinner',
};

export default function ReadingList({ selectedDate, onDateChange, compact = false, searchQuery = '' }) {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: compact ? 5 : 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);

  const fetchReadings = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: pagination.page, limit: pagination.limit };
      if (selectedDate) {
        params.date = selectedDate;
      }
      const response = await readingsAPI.getAll(params);
      setReadings(response.data.readings || []);
      setPagination(prev => ({ ...prev, ...response.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error || (err.code === 'ERR_NETWORK'
        ? 'Could not connect to the server. Make sure the API and database are running, then try again.'
        : 'We couldn’t load your readings. Please try again.'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReadings();
  }, [selectedDate, pagination.page]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this reading?')) return;

    try {
      await readingsAPI.delete(id);
      fetchReadings();
    } catch (err) {
      setError('Failed to delete reading. Please try again.');
      console.error(err);
    }
  };

  const handleEdit = (reading) => {
    setEditingId(reading.id);
  };

  const handleFormSuccess = () => {
    setEditingId(null);
    fetchReadings();
  };

  const handleFormCancel = () => {
    setEditingId(null);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const visibleReadings = readings.filter((reading) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return [formatDate(reading.reading_date), reading.time_slot, reading.value]
      .some((value) => String(value).toLowerCase().includes(query));
  });

  if (loading && readings.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
        <p className="mt-2 text-gray-500">Loading readings...</p>
      </div>
    );
  }

  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? 'dashboard-readings' : ''}`} aria-label="Blood glucose readings">
      {/* Header with date filter */}
      {compact ? (
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent readings</h2>
            <p className="mt-0.5 text-xs text-slate-500">Your latest glucose log</p>
          </div>
          <span className="w-fit rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'}
          </span>
        </div>
      ) : (
      <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <label htmlFor="date-filter" className="text-sm font-semibold text-slate-700">
            Filter by date
          </label>
          <input
            type="date"
            id="date-filter"
            value={selectedDate || ''}
            onChange={(e) => onDateChange(e.target.value || null)}
            max={new Date().toISOString().split('T')[0]}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          />
          {selectedDate && (
            <button
              onClick={() => onDateChange(null)}
              className="rounded-md px-2 py-1 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
            >
              Clear filter
            </button>
          )}
        </div>
        <span className="text-sm text-slate-500" aria-live="polite">
          {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'}
        </span>
      </div>
      )}

      {error && (
        <div className="flex flex-col gap-3 border-b border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <span>{error}</span>
          <button type="button" onClick={fetchReadings} disabled={loading} className="shrink-0 self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-60 sm:self-auto">
            {loading ? 'Retrying…' : 'Try again'}
          </button>
        </div>
      )}

      {/* Readings Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Time Slot
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Glucose (mg/dL)
              </th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {readings.length === 0 && error ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-sm text-rose-700">
                  Readings aren’t available right now. Check the connection and try again.
                </td>
              </tr>
            ) : visibleReadings.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-14 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center">
                    <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600" aria-hidden="true">
                      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M8 3v3m8-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Z" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 13h3m-3 4h3" strokeWidth="1.7" strokeLinecap="round"/></svg>
                    </span>
                    <span className="font-semibold text-slate-800">{searchQuery ? 'No matching readings' : selectedDate ? 'No readings for this date' : 'No readings yet'}</span>
                    <span className="mt-1 text-sm text-slate-500">{searchQuery ? 'Try another name, date, time slot, or value.' : selectedDate ? `Nothing was logged on ${formatDate(selectedDate)}.` : 'Your glucose readings will appear here once you log them.'}</span>
                  </div>
                </td>
              </tr>
            ) : (
              visibleReadings.map((reading) => (
                <tr key={reading.id} className={`transition-colors hover:bg-slate-50 ${editingId === reading.id ? 'bg-indigo-50' : ''}`}>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                    {formatDate(reading.reading_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                    {TIME_SLOT_LABELS[reading.time_slot] || reading.time_slot}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-900">
                    {reading.value} <span className="font-normal text-slate-500">mg/dL</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-medium">
                    {editingId === reading.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={handleFormCancel}
                          className="text-indigo-600 hover:text-indigo-900 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleEdit(reading)}
                          className="text-indigo-600 hover:text-indigo-900 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(reading.id)}
                          className="text-red-600 hover:text-red-900 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
            {editingId && (
              <tr>
                <td colSpan={4} className="px-4 py-2 border-t border-gray-200">
                  <ReadingForm
                    initialData={readings.find(r => r.id === editingId)}
                    onSuccess={handleFormSuccess}
                    onCancel={handleFormCancel}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Page {pagination.page} of {pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={!pagination.hasPrev}
              className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={!pagination.hasNext}
              className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
