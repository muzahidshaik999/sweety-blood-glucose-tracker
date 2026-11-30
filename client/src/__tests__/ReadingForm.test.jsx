import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from '../components/ReadingForm';
import { vi } from 'vitest';

// Mock the API
vi.mock('../services/api', () => ({
  readingsAPI: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

import { readingsAPI } from '../services/api';

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

describe('ReadingForm', () => {
  const mockOnSuccess = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnSuccess.mockClear();
    mockOnCancel.mockClear();
  });

  const renderForm = (props = {}) => {
    return render(
      <ReadingForm
        onSuccess={mockOnSuccess}
        onCancel={mockOnCancel}
        {...props}
      />
    );
  };

  test('renders form with all fields', () => {
    renderForm();

    expect(screen.getByLabelText(/date \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value \(mg\/dl\) \*/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add reading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  test('shows error when value is empty', async () => {
    renderForm();

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(readingsAPI.create).not.toHaveBeenCalled();
  });

  test('shows error when value is below 40', async () => {
    renderForm();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '30');

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(readingsAPI.create).not.toHaveBeenCalled();
  });

  test('shows error when value is above 600', async () => {
    renderForm();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '700');

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(readingsAPI.create).not.toHaveBeenCalled();
  });

  test('rejects decimal glucose values', async () => {
    renderForm();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    fireEvent.change(valueInput, { target: { value: '120.5' } });
    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(readingsAPI.create).not.toHaveBeenCalled();
  });

  test('shows error when date is in the future', async () => {
    renderForm();

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = localDateKey(tomorrow);

    const dateInput = screen.getByLabelText(/date \*/i);
    fireEvent.change(dateInput, { target: { value: tomorrowStr } });

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '100');

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(readingsAPI.create).not.toHaveBeenCalled();
  });

  test('submits successfully with valid data', async () => {
    readingsAPI.create.mockResolvedValue({ data: { id: 1 } });

    renderForm();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '120');

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalled();
    });

    expect(readingsAPI.create).toHaveBeenCalledWith({
      reading_date: expect.any(String),
      time_slot: 'Morning (fasting)',
      value: 120,
    });
  });

  test('pre-fills form when editing', () => {
    const initialData = {
      id: 1,
      reading_date: '2026-10-15',
      time_slot: 'After lunch',
      value: 140,
    };

    renderForm({ initialData });

    expect(screen.getByLabelText(/date \*/i)).toHaveValue('2026-10-15');
    expect(screen.getByLabelText(/time slot \*/i)).toHaveValue('After lunch');
    // The input value could be string or number depending on jsdom behavior
    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    expect(valueInput).toHaveValue(140); // Accept either string or number
    expect(screen.getByRole('button', { name: /update/i })).toBeInTheDocument();
  });

  test('calls update API when editing', async () => {
    readingsAPI.update.mockResolvedValue({ data: { id: 1 } });

    const initialData = {
      id: 1,
      reading_date: '2026-10-15',
      time_slot: 'After lunch',
      value: 140,
    };

    renderForm({ initialData });

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '150');

    const submitButton = screen.getByRole('button', { name: /update/i });
    await userEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalled();
    });

    expect(readingsAPI.update).toHaveBeenCalledWith(1, {
      reading_date: '2026-10-15',
      time_slot: 'After lunch',
      value: 150,
    });
  });

  test('calls onCancel when cancel button clicked', async () => {
    renderForm();

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await userEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  test('displays server error message', async () => {
    readingsAPI.create.mockRejectedValue({
      response: { data: { error: 'You already have an After breakfast reading for this date.' } },
    });

    renderForm();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '120');

    const timeSlotSelect = screen.getByLabelText(/time slot \*/i);
    await userEvent.selectOptions(timeSlotSelect, 'After breakfast');

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('You already have an After breakfast reading for this date.')).toBeInTheDocument();
  });

  test('clears field error when user starts typing', async () => {
    renderForm();

    const submitButton = screen.getByRole('button', { name: /add reading/i });
    await userEvent.click(submitButton);

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();

    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\) \*/i);
    await userEvent.type(valueInput, '1');

    expect(screen.queryByText('Please enter a glucose value.')).not.toBeInTheDocument();
  });

  // Note: Non-integer values (e.g., 100.5) are prevented by the HTML5 number input with step="1"
  // in real browsers. The server-side validation handles this case.
});
