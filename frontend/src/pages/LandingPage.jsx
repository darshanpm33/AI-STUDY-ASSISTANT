import { Link } from 'react-router-dom';
import {
  Sparkles,
  BookOpen,
  MessageSquareText,
  BrainCircuit,
  TrendingUp,
  ShieldCheck,
  Layers,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: MessageSquareText,
    title: 'Page-Cited RAG Study Chat',
    desc: 'Ask questions across your lecture PDFs and TXT notes. Get grounded answers with exact document titles, page numbers, and source snippets.',
  },
  {
    icon: BrainCircuit,
    title: 'Intelligent AI Quiz Studio',
    desc: 'Generate MCQ and True/False quizzes by difficulty. Answers stay protected server-side until you submit.',
  },
  {
    icon: TrendingUp,
    title: 'Adaptive Learning Engine',
    desc: 'Tracks topic-wise and difficulty-wise accuracy to pinpoint weak areas and recommend what to revise next.',
  },
  {
    icon: Layers,
    title: 'Smart Revision & Flashcards',
    desc: 'Auto-generate flashcards, schedule spaced-repetition reviews, and build exam-ready revision summaries.',
  },
  {
    icon: BookOpen,
    title: 'Structured Study Workspace',
    desc: 'Organize notes by subject, preview extracted text, search across materials, and monitor processing status.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure by Design',
    desc: 'Your notes, chats, and quiz history are isolated to your account with strict ownership checks and prompt-injection defenses.',
  },
];

const steps = [
  {
    step: '01',
    title: 'Upload Your Materials',
    desc: 'Create subjects and upload lecture PDFs or TXT notes. DARSH GPT extracts text page-by-page and indexes it securely.',
  },
  {
    step: '02',
    title: 'Learn & Test Yourself',
    desc: 'Chat with your notes using cited RAG or launch timed AI quizzes tailored to your target difficulty.',
  },
  {
    step: '03',
    title: 'Adapt & Master',
    desc: 'Review weak-topic analytics, flip spaced-repetition flashcards, and follow a personalized AI study plan.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-800 to-brand-600 flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-lg tracking-tight text-navy-900">DARSH GPT</span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition"
              >
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold shadow-md shadow-brand-600/20 hover:opacity-95 transition"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-24 sm:pt-24 sm:pb-32">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(124,58,237,0.10),_transparent_50%),radial-gradient(circle_at_bottom_left,_rgba(30,58,138,0.08),_transparent_50%)]" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Your Personal AI-Powered Learning Companion
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-navy-900 leading-[1.1]">
            Study Smarter with{' '}
            <span className="bg-gradient-to-r from-navy-700 via-brand-600 to-indigo-500 bg-clip-text text-transparent">
              Document-Grounded AI
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Upload your lecture PDFs and notes, get cited answers without hallucinations, practice with adaptive quizzes, and turn weak topics into mastery.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? '/app' : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-navy-800 to-brand-600 text-white font-semibold shadow-xl shadow-brand-600/25 hover:scale-[1.01] transition"
            >
              Start Learning Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition"
            >
              Sign In to Workspace
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600" /> Page-level RAG citations
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600" /> Zero-leak quiz grading
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600" /> Adaptive weak-topic engine
            </span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold text-navy-900">Built for Real Academic Mastery</h2>
            <p className="mt-3 text-slate-600">
              Every module in DARSH GPT connects together—from your uploaded PDFs to your quiz mistakes and daily study schedule.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-200 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-navy-900">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold text-navy-900">How DARSH GPT Works</h2>
            <p className="mt-3 text-slate-600">Three focused steps from raw notes to exam confidence.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div key={s.step} className="relative p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-3xl font-extrabold text-brand-600/30">{s.step}</span>
                <h3 className="mt-2 text-lg font-bold text-navy-900">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-navy-900 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Sparkles className="w-4 h-4 text-brand-500" /> DARSH GPT
          </div>
          <p>Your Personal AI-Powered Learning Companion.</p>
        </div>
      </footer>
    </div>
  );
}
