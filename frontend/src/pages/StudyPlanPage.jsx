import { useEffect, useState } from 'react';
import { CalendarCheck, Sparkles, Loader2, Trash2, AlertCircle } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function StudyPlanPage() {
  const [subjects, setSubjects] = useState([]);
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({
    subjectId: '',
    goal: '',
    dailyMinutes: 60,
    targetDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [subRes, planRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/revision/study-plans'),
      ]);
      const subs = subRes.data.data.subjects;
      setSubjects(subs);
      setPlans(planRes.data.data.plans);
      if (!form.subjectId && subs.length > 0) {
        setForm((f) => ({ ...f, subjectId: subs[0]._id }));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      await api.post('/revision/study-plans/generate', {
        ...form,
        dailyMinutes: Number(form.dailyMinutes),
      });
      setForm((f) => ({ ...f, goal: '' }));
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to generate study plan'));
    } finally {
      setGenerating(false);
    }
  };

  const toggleSession = async (plan, sessionIndex) => {
    const updatedSessions = plan.sessions.map((s, idx) =>
      idx === sessionIndex ? { ...s, completed: !s.completed } : s
    );
    try {
      await api.patch(`/revision/study-plans/${plan._id}`, { sessions: updatedSessions });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/revision/study-plans/${id}`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4 h-fit">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-brand-600" /> Create AI Study Plan
        </h2>
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
          <select
            required
            value={form.subjectId}
            onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">Select subject...</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Learning Goal</label>
          <input
            type="text"
            required
            placeholder="e.g., Master CPU scheduling & deadlocks for midterms"
            value={form.goal}
            onChange={(e) => setForm({ ...form, goal: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Daily Mins</label>
            <input
              type="number"
              min={15}
              max={480}
              value={form.dailyMinutes}
              onChange={(e) => setForm({ ...form, dailyMinutes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Target Date</label>
            <input
              type="date"
              required
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={generating || !form.subjectId}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'Building Plan...' : 'Generate Study Plan'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-4">
        {plans.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-dashed border-slate-300 text-center text-sm text-slate-500">
            No study plans yet. Set a goal and target date to generate a realistic schedule.
          </div>
        ) : (
          plans.map((plan) => (
            <div key={plan._id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-navy-900">{plan.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {plan.subjectId?.name} • {plan.dailyMinutes} mins/day • Goal: {plan.goal}
                  </p>
                </div>
                <button onClick={() => handleDelete(plan._id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {plan.sessions.map((s, idx) => (
                  <label
                    key={s._id || idx}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      s.completed ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-200/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={s.completed}
                      onChange={() => toggleSession(plan, idx)}
                      className="mt-0.5 rounded border-slate-300 text-brand-600"
                    />
                    <div className="text-sm">
                      <p className={`font-semibold ${s.completed ? 'line-through text-slate-400' : 'text-navy-900'}`}>
                        {s.dateLabel}: {s.topic} ({s.durationMinutes}m)
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{s.activity}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
