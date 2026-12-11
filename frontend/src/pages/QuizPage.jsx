import { useEffect, useState } from 'react';
import {
  BrainCircuit,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function QuizPage() {
  const [subjects, setSubjects] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [form, setForm] = useState({
    subjectId: '',
    numQuestions: 5,
    difficulty: 'mixed',
    questionType: 'mcq',
    timeLimitSeconds: 0,
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Active Quiz Taking State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const loadData = async () => {
    try {
      const [subRes, quizRes] = await Promise.all([api.get('/subjects'), api.get('/quizzes')]);
      const subs = subRes.data.data.subjects;
      setSubjects(subs);
      setQuizzes(quizRes.data.data.quizzes);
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

  useEffect(() => {
    if (!activeQuiz || !activeQuiz.timeLimitSeconds || result) return;
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          handleSubmitQuiz(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeQuiz, secondsLeft, result]);

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setCurrentIndex(0);
    setAnswers({});
    setResult(null);
    setStartTime(Date.now());
    setSecondsLeft(quiz.timeLimitSeconds || 0);
    setError('');
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setGenerating(true);
    try {
      const res = await api.post('/quizzes/generate', {
        ...form,
        numQuestions: Number(form.numQuestions),
        timeLimitSeconds: Number(form.timeLimitSeconds),
      });
      await loadData();
      startQuiz(res.data.data.quiz);
    } catch (err) {
      setError(getErrorMessage(err, 'Quiz generation failed'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = async (autoSubmit = false) => {
    if (!activeQuiz || submitting) return;
    if (!autoSubmit && !window.confirm('Submit your quiz answers for grading?')) return;

    setSubmitting(true);
    setError('');
    try {
      const elapsed = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
      const payload = {
        answers: activeQuiz.questions.map((q) => ({
          questionId: q._id,
          selectedAnswer: answers[q._id] || '',
        })),
        timeTakenSeconds: elapsed,
      };
      const res = await api.post(`/quizzes/${activeQuiz._id}/submit`, payload);
      setResult(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit quiz'));
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-gradient-to-r from-navy-900 to-brand-700 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand-100 font-semibold">Quiz Results</p>
            <h2 className="text-2xl font-bold mt-1">{activeQuiz.title}</h2>
            <p className="text-sm text-slate-200 mt-1">
              {result.attempt.correctCount} of {result.attempt.totalQuestions} correct
            </p>
          </div>
          <div className="text-center bg-white/15 px-6 py-3 rounded-2xl">
            <span className="text-3xl font-extrabold">{result.attempt.score}%</span>
          </div>
        </div>

        <div className="space-y-4">
          {result.review.map((r, i) => (
            <div key={r.questionId} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-sm text-navy-900">
                  {i + 1}. {r.prompt}
                </p>
                {r.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-600">
                Your answer: <strong className={r.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>{r.selectedAnswer || 'Skipped'}</strong>
                {!r.isCorrect && (
                  <> • Correct answer: <strong className="text-emerald-700">{r.correctAnswer}</strong></>
                )}
              </p>
              {r.explanation && (
                <p className="text-xs bg-slate-50 p-3 rounded-xl text-slate-700 border border-slate-100">
                  <strong>Explanation:</strong> {r.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            setActiveQuiz(null);
            setResult(null);
          }}
          className="px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition"
        >
          Back to Quiz Studio
        </button>
      </div>
    );
  }

  if (activeQuiz) {
    const q = activeQuiz.questions[currentIndex];
    const progress = Math.round(((currentIndex + 1) / activeQuiz.questions.length) * 100);

    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-navy-900">{activeQuiz.title}</h2>
            <p className="text-xs text-slate-500">
              Question {currentIndex + 1} of {activeQuiz.questions.length} • {q.topic} ({q.difficulty})
            </p>
          </div>
          {activeQuiz.timeLimitSeconds > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" /> {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, '0')}
            </div>
          )}
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="space-y-4">
          <p className="text-base font-semibold text-navy-900">{q.prompt}</p>
          <div className="space-y-2.5">
            {q.options.map((opt) => {
              const selected = answers[q._id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers({ ...answers, [q._id]: opt })}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition ${
                    selected
                      ? 'border-brand-600 bg-brand-50 text-brand-700 font-semibold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => i - 1)}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {currentIndex < activeQuiz.questions.length - 1 ? (
            <button
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => handleSubmitQuiz(false)}
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold"
            >
              {submitting ? 'Grading...' : 'Submit Quiz'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-brand-600" /> Generate AI Quiz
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Questions</label>
            <input
              type="number"
              min={3}
              max={20}
              value={form.numQuestions}
              onChange={(e) => setForm({ ...form, numQuestions: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Difficulty</label>
            <select
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="mixed">Mixed</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Format</label>
            <select
              value={form.questionType}
              onChange={(e) => setForm({ ...form, questionType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="mcq">Multiple Choice</option>
              <option value="true_false">True / False</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Timer (mins)</label>
            <select
              value={form.timeLimitSeconds}
              onChange={(e) => setForm({ ...form, timeLimitSeconds: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value={0}>Untimed</option>
              <option value={300}>5 minutes</option>
              <option value={600}>10 minutes</option>
              <option value={900}>15 minutes</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={generating || !form.subjectId}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {generating && <Loader2 className="w-4 h-4 animate-spin" />}
          {generating ? 'Generating Quiz...' : 'Generate & Start Quiz'}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-navy-900">Your Generated Quizzes</h2>
        {quizzes.length === 0 ? (
          <p className="text-sm text-slate-400">No quizzes generated yet. Use the generator to create one from your notes.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {quizzes.map((qz) => (
              <div key={qz._id} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-sm text-navy-900">{qz.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {qz.questionCount} questions • {qz.difficulty} • {qz.questionType}
                  </p>
                </div>
                <button
                  onClick={() => startQuiz(qz)}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-brand-600 hover:text-white text-navy-900 text-xs font-semibold transition"
                >
                  Attempt Quiz
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
