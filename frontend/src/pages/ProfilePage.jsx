import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    targetExam: user?.targetExam || '',
    studyGoal: user?.studyGoal || '',
    dailyStudyMinutes: user?.dailyStudyMinutes || 60,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      await updateProfile({
        ...form,
        dailyStudyMinutes: Number(form.dailyStudyMinutes),
      });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
      <div>
        <h2 className="text-lg font-bold text-navy-900">Student Profile</h2>
        <p className="text-xs text-slate-500">{user?.email}</p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">
          <CheckCircle2 className="w-4 h-4" /> Profile updated successfully
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Target Exam / Course</label>
          <input
            type="text"
            value={form.targetExam}
            onChange={(e) => setForm({ ...form, targetExam: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Study Goal</label>
          <input
            type="text"
            value={form.studyGoal}
            onChange={(e) => setForm({ ...form, studyGoal: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Daily Study Minutes</label>
          <input
            type="number"
            min={10}
            max={720}
            value={form.dailyStudyMinutes}
            onChange={(e) => setForm({ ...form, dailyStudyMinutes: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 inline-flex items-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Changes
        </button>
      </form>
    </div>
  );
}
