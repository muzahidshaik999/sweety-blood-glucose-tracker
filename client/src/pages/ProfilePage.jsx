import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileAPI } from '../services/api';
import DashboardSidebar from '../components/DashboardSidebar';
import './Dashboard.css';

const emptyProfile = {
  name: '', date_of_birth: '', gender: '', blood_group: '', height_cm: '', weight_kg: '',
  diabetes_type: '', diagnosis_date: '', medications: '', allergies: '', care_notes: '',
};

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const profileFields = [
  { name: 'name', label: 'Full name', type: 'text', required: true, placeholder: 'Your name' },
  { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
  { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Non-binary', 'Prefer not to say', 'Other'] },
  { name: 'blood_group', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'] },
  { name: 'height_cm', label: 'Height', type: 'number', placeholder: 'e.g. 168', suffix: 'cm', min: 40, max: 250, step: 0.1 },
  { name: 'weight_kg', label: 'Weight', type: 'number', placeholder: 'e.g. 65', suffix: 'kg', min: 2, max: 500, step: 0.1 },
  { name: 'diabetes_type', label: 'Diabetes status', type: 'select', options: ['Type 1', 'Type 2', 'Gestational', 'Prediabetes', 'Other', 'Not diagnosed'] },
  { name: 'diagnosis_date', label: 'Diagnosis date', type: 'date' },
];

function ProfileField({ field, value, onChange }) {
  const common = {
    id: field.name,
    name: field.name,
    value: value ?? '',
    onChange: (event) => onChange(field.name, event.target.value),
    required: field.required,
  };
  return (
    <label className="health-profile-field" htmlFor={field.name}>
      <span>{field.label}{field.required && <i aria-hidden="true"> *</i>}</span>
      {field.type === 'select' ? (
        <select {...common}>
          <option value="">Choose an option</option>
          {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <div className={field.suffix ? 'health-profile-input-with-unit' : ''}>
        <input {...common} type={field.type} placeholder={field.placeholder} min={field.min} max={field.type === 'date' ? localDateKey(new Date()) : field.max} step={field.step} maxLength={field.type === 'text' ? 100 : undefined} />
          {field.suffix && <span>{field.suffix}</span>}
        </div>
      )}
    </label>
  );
}

export default function ProfilePage() {
  const { user, saveProfile } = useAuth();
  const [form, setForm] = useState({ ...emptyProfile, name: user?.name || '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    profileAPI.get()
      .then(({ data }) => {
        if (active) setForm(Object.fromEntries(Object.keys(emptyProfile).map((key) => [key, data[key] ?? (key === 'name' ? user?.name || '' : '')])));
      })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.error || 'Could not load your health profile. Please try again.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.name]);

  const handleChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setSaved(false);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const profile = await saveProfile(form);
      setForm(Object.fromEntries(Object.keys(emptyProfile).map((key) => [key, profile[key] ?? ''])));
      setSaved(true);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-app-shell">
      <DashboardSidebar />
      <div className="dashboard-main-column">
        <header className="dashboard-topbar reports-topbar">
          <div className="reports-topbar-title"><strong>Health profile</strong><span>Your personal health details</span></div>
          <div className="dashboard-profile"><span className="dashboard-avatar">{(user?.name || 'S').trim().charAt(0).toUpperCase()}</span><strong>{user?.name || 'Your account'}</strong></div>
        </header>

        <main className="dashboard-content health-profile-content">
          <div className="dashboard-welcome reports-welcome">
            <div>
              <p className="dashboard-eyebrow">YOUR DETAILS, IN ONE PLACE</p>
              <h1>Health profile</h1>
              <p className="dashboard-subtitle">Add the details that help you keep your glucose history organized.</p>
            </div>
          </div>

          {error && <div className="health-profile-message error" role="alert">{error}</div>}
          {saved && <div className="health-profile-message success" role="status">Your health profile has been saved.</div>}

          {loading ? (
            <div className="health-profile-loading" role="status">Loading your profile…</div>
          ) : (
            <form className="health-profile-card" onSubmit={handleSubmit}>
              <section className="health-profile-section">
                <div className="health-profile-section-heading"><span className="health-profile-section-icon">01</span><div><h2>About you</h2><p>Basic details for your personal health record.</p></div></div>
                <div className="health-profile-fields">
                  {profileFields.slice(0, 6).map((field) => <ProfileField key={field.name} field={field} value={form[field.name]} onChange={handleChange} />)}
                </div>
              </section>

              <section className="health-profile-section">
                <div className="health-profile-section-heading"><span className="health-profile-section-icon">02</span><div><h2>Glucose care</h2><p>Optional details to keep alongside your readings and reports.</p></div></div>
                <div className="health-profile-fields health-profile-fields-two">
                  {profileFields.slice(6).map((field) => <ProfileField key={field.name} field={field} value={form[field.name]} onChange={handleChange} />)}
                  <label className="health-profile-field" htmlFor="medications"><span>Medications</span><textarea id="medications" name="medications" rows="3" maxLength="2000" placeholder="List medicines you want to keep track of" value={form.medications} onChange={(event) => handleChange('medications', event.target.value)} /></label>
                  <label className="health-profile-field" htmlFor="allergies"><span>Allergies</span><textarea id="allergies" name="allergies" rows="3" maxLength="2000" placeholder="Add known allergies, if any" value={form.allergies} onChange={(event) => handleChange('allergies', event.target.value)} /></label>
                  <label className="health-profile-field health-profile-field-wide" htmlFor="care_notes"><span>Notes for your care team</span><textarea id="care_notes" name="care_notes" rows="4" maxLength="2000" placeholder="Add any personal notes you want to keep with your glucose history" value={form.care_notes} onChange={(event) => handleChange('care_notes', event.target.value)} /></label>
                </div>
              </section>

              <div className="health-profile-footer">
                <p>Your profile is private to your account. Add only the details you choose.</p>
                <button className="dashboard-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
              </div>
            </form>
          )}
          <footer className="dashboard-footer">Your profile helps organize your own health history; it does not replace professional medical advice.</footer>
        </main>
      </div>
    </div>
  );
}
