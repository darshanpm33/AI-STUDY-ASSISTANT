import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  CheckSquare,
  Award,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/analytics/dashboard');
        setData(res.data.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load dashboard analytics'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  const summary = data?.summary || {};
  const stats = [
    { label: 'Subjects', value: summary.totalSubjects ?? 0, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Uploaded Notes', value: summary.totalNotes ?? 0, icon: FileText, color: 'text-violet-600 bg-violet-50' },
    { label: 'Quizzes Attempted', value: summary.totalQuizzesAttempted ?? 0, icon: CheckSquare, color: 'text-sky-600 bg-sky-50' },
    { label: 'Average Score', value: `${summary.averageScore ?? 0}%`, icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Best Score', value: `${summary.bestScore ?? 0}%`, icon: Award, color: 'text-amber-600 bg-amber-50' },
  ];

  const trends = data?.performanceTrends || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900">{value}</p>
          </div>
        ))}
      </div>

      {/* Adaptive Recommendations */}
      <div className="bg-gradient-to-r from-navy-900 to-brand-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-100" />
            <h2 className="text-base font-semibold">Adaptive Learning Recommendations</h2>
          </div>
          <Link
            to="/app/revision"
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-lg transition"
          >
            Go to Smart Revision <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(data?.recommendations || []).map((rec, idx) => (
            <div key={idx} className="bg-white/10 backdrop-blur rounded-xl p-4 border border-white/10">
              <p className="text-sm font-semibold">{rec.title}</p>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">{rec.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts & Topics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Trend */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h3 className="text-base font-semibold text-navy-900 mb-4">Quiz Score Trend</h3>
          {trends.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-slate-400 text-sm">
              <p>No quiz attempts yet.</p>
              <Link to="/app/quizzes" className="mt-2 text-brand-600 font-medium hover:underline">
                Generate your first quiz
              </Link>
            </div>
          ) : (
            <div className="h-48 flex items-end gap-3 pt-4">
              {trends.map((pt, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                  <span className="text-xs font-semibold text-navy-800">{pt.score}%</span>
                  <div className="w-full bg-slate-100 rounded-t-lg h-32 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-navy-700 to-brand-500 rounded-t-lg transition-all"
                      style={{ height: `${Math.max(pt.score, 6)}%` }}
                      title={`${pt.quizTitle}: ${pt.score}%`}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 truncate w-full text-center">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weak & Strong Topics */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-1.5 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Weakest Topics
            </h3>
            {(data?.weakestTopics || []).length === 0 ? (
              <p className="text-xs text-slate-400">No weak topics detected yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.weakestTopics.map((t, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 truncate pr-2">{t.topic}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-navy-900 mb-3">Strongest Topics</h3>
            {(data?.strongestTopics || []).length === 0 ? (
              <p className="text-xs text-slate-400">Complete quizzes to see your strengths.</p>
            ) : (
              <div className="space-y-2.5">
                {data.strongestTopics.map((t, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 truncate pr-2">{t.topic}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subject Performance & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h3 className="text-base font-semibold text-navy-900 mb-4">Subject-Wise Performance</h3>
          {(data?.subjectPerformance || []).length === 0 ? (
            <p className="text-sm text-slate-400">Take quizzes in your subjects to compare performance.</p>
          ) : (
            <div className="space-y-3.5">
              {data.subjectPerformance.map((s) => (
                <div key={s.subjectId}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{s.subjectName}</span>
                    <span className="font-semibold text-navy-900">{s.averageScore}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-navy-700 to-brand-500 rounded-full"
                      style={{ width: `${s.averageScore}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h3 className="text-base font-semibold text-navy-900 mb-4">Recent Quiz Activity</h3>
          {(data?.recentActivity || []).length === 0 ? (
            <p className="text-sm text-slate-400">No recent quiz submissions.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((act) => (
                <div key={act._id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{act.quizTitle}</p>
                    <p className="text-xs text-slate-500">
                      {act.subjectName} • {act.correctCount}/{act.totalQuestions} correct
                    </p>
                  </div>
                  <span className="font-bold text-brand-700">{act.score}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
