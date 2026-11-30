import { useState, useEffect } from 'react';
import { readingsAPI } from '../services/api';

const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner'
];

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function ReadingForm({ initialData, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    reading_date: localDateKey(new Date()),
    time_slot: 'Morning (fasting)',
    value: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({});
  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        reading_date: initialData.reading_date,
        time_slot: initialData.time_slot,
        value: initialData.value.toString(),
      });
      setErrors({});
      setTouched({});
    }
  }, [initialData]);

  const validateField = (name, value) => {
    if (name === 'value') {
      if (!value || value.trim() === '') {
        return 'Please enter a glucose value.';
      }
      const numValue = Number(value);
      if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
        return 'Value must be between 40 and 600 mg/dl.';
      }
    }
    if (name === 'reading_date') {
      const today = localDateKey(new Date());
      if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return 'Please enter a valid reading date.';
      }
      if (value > today) {
        return 'Date cannot be in the future.';
      }
    }
    return null;
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate value
    const valueError = validateField('value', formData.value);
    if (valueError) newErrors.value = valueError;

    // Validate date
    const dateError = validateField('reading_date', formData.reading_date);
    if (dateError) newErrors.reading_date = dateError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    if (error) {
      setErrors(prev => ({ ...prev, [name]: error }));
    } else {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user types if field was already touched or has error
    if (touched[name] || errors[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
    if (errors.submit) {
      setErrors(prev => ({ ...prev, submit: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all fields as touched
    setTouched({ reading_date: true, time_slot: true, value: true });

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const data = {
        reading_date: formData.reading_date,
        time_slot: formData.time_slot,
        value: Number(formData.value),
      };

      if (isEditing) {
        await readingsAPI.update(initialData.id, data);
      } else {
        await readingsAPI.create(data);
      }

      onSuccess?.();
    } catch (error) {
      if (error.response?.data?.error) {
        setErrors({ submit: error.response.data.error });
      } else {
        setErrors({ submit: 'An error occurred. Please try again.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const maxDate = localDateKey(new Date());

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        {isEditing ? 'Edit Reading' : 'Add New Reading'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Date */}
          <div>
            <label htmlFor="reading_date" className="block text-sm font-medium text-gray-700 mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              id="reading_date"
              name="reading_date"
              value={formData.reading_date}
              onChange={handleChange}
              onBlur={handleBlur}
              max={maxDate}
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                errors.reading_date ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.reading_date && touched.reading_date && (
              <p className="mt-1 text-sm text-red-600">{errors.reading_date}</p>
            )}
          </div>

          {/* Time Slot */}
          <div>
            <label htmlFor="time_slot" className="block text-sm font-medium text-gray-700 mb-1">
              Time Slot <span className="text-red-500">*</span>
            </label>
            <select
              id="time_slot"
              name="time_slot"
              value={formData.time_slot}
              onChange={handleChange}
              onBlur={handleBlur}
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                errors.time_slot ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              {TIME_SLOTS.map(slot => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>

          {/* Value */}
          <div>
            <label htmlFor="value" className="block text-sm font-medium text-gray-700 mb-1">
              Glucose Value (mg/dl) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="value"
              name="value"
              value={formData.value}
              onChange={handleChange}
              onBlur={handleBlur}
              min="40"
              max="600"
              step="1"
              placeholder="e.g., 120"
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                errors.value ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.value && touched.value && (
              <p className="mt-1 text-sm text-red-600">{errors.value}</p>
            )}
          </div>
        </div>

        {errors.submit && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
            {errors.submit}
          </div>
        )}

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Saving...' : (isEditing ? 'Update' : 'Add Reading')}
          </button>
        </div>
      </form>
    </div>
  );
}
