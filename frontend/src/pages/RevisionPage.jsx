import { useEffect, useState } from 'react';
import { Layers, Sparkles, RefreshCw, CheckCircle2, Loader2, AlertCircle, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function RevisionPage() {
  const [tab, setTab] = useState('flashcards');
  const [subjects, setSubjects] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [flippedId, setFlippedId] = useState(null);
  const [summaryText, setSummaryText] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [subRes, fcRes, schRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/revision/flashcards'),
        api.get('/revision/schedules'),
      ]);
      const subs = subRes.data.data.subjects;
      setSubjects(subs);
      setFlashcards(fcRes.data.data.flashcards);
      setSchedules(schRes.data.data.schedules);
      if (!subjectId && subs.length > 0) setSubjectId(subs[0]._id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateFlashcards = async () => {
    if (!subjectId) return;
    setLoadingAI(true);
    setError('');
    try {
      await api.post('/revision/flashcards/generate', { subjectId, count: 6 });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingAI(false);
    }
  };

  const handleReviewCard = async (id, remembered) => {
    try {
      await api.patch(`/revision/flashcards/${id}/review`, { remembered });
      setFlippedId(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteCard = async (id) => {
    try {
      await api.delete(`/revision/flashcards/${id}`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSyncWeakTopics = async () => {
    try {
      await api.post('/revision/schedules/sync');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleMarkRevised = async (id) => {
    try {
      await api.patch(`/revision/schedules/${id}/revise`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleGenerateSummary = async () => {
    if (!subjectId) return;
    setLoadingAI(true);
    setError('');
    try {
      const res = await api.post('/revision/summary', { subjectId });
      setSummaryText(res.data.data.summary);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-slate-200">
          {[
            { id: 'flashcards', label: 'Flashcards' },
            { id: 'queue', label: 'Weak-Topic Queue' },
            { id: 'summary', label: 'Revision Summary' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                tab === t.id ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">Select subject...</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>

          {tab === 'flashcards' && (
            <button
              onClick={handleGenerateFlashcards}
              disabled={loadingAI || !subjectId}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              AI Generate Cards
            </button>
          )}

          {tab === 'queue' && (
            <button
              onClick={handleSyncWeakTopics}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" /> Sync Weak Topics
            </button>
          )}

          {tab === 'summary' && (
            <button
              onClick={handleGenerateSummary}
              disabled={loadingAI || !subjectId}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Summary
            </button>
          )}
        </div>
      </div>

      {tab === 'flashcards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flashcards.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl p-10 border border-dashed border-slate-300 text-center text-sm text-slate-500">
              No flashcards yet. Select a subject and click &ldquo;AI Generate Cards&rdquo;.
            </div>
          ) : (
            flashcards.map((fc) => {
              const isFlipped = flippedId === fc._id;
              return (
                <div
                  key={fc._id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4 min-h-[200px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700">
                      {fc.topic} • {fc.intervalDays}d interval
                    </span>
                    <button onClick={() => handleDeleteCard(fc._id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div
                    onClick={() => setFlippedId(isFlipped ? null : fc._id)}
                    className="cursor-pointer py-2 text-sm text-navy-900 font-medium leading-relaxed"
                  >
                    {isFlipped ? (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 font-normal">
                        {fc.back}
                      </div>
                    ) : (
                      <p>{fc.front}</p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-2">
                      {isFlipped ? 'Click to show question' : 'Click to reveal answer'}
                    </p>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleReviewCard(fc._id, false)}
                      className="flex-1 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                    >
                      Needs Review
                    </button>
                    <button
                      onClick={() => handleReviewCard(fc._id, true)}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                    >
                      Remembered
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'queue' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
          {schedules.length === 0 ? (
            <p className="text-sm text-slate-500">
              No pending revision items. Click &ldquo;Sync Weak Topics&rdquo; after taking quizzes.
            </p>
          ) : (
            schedules.map((sch) => (
              <div key={sch._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-navy-900">{sch.topic}</p>
                  <p className="text-xs text-slate-500">
                    {sch.subjectId?.name || 'Subject'} • {sch.reason}
                  </p>
                </div>
                {sch.status === 'revised' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Revised
                  </span>
                ) : (
                  <button
                    onClick={() => handleMarkRevised(sch._id)}
                    className="px-3.5 py-1.5 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700"
                  >
                    Mark Revised
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'summary' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          {summaryText ? (
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-slate-700 leading-relaxed">
              {summaryText}
            </div>
          ) : (
            <p className="text-sm text-slate-500 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-600" /> Select a subject and click &ldquo;Generate Summary&rdquo; to create an exam-ready cheat sheet from your notes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
