import { useEffect, useState } from 'react';
import {
  Send,
  Plus,
  Trash2,
  BookOpen,
  Sparkles,
  AlertCircle,
  Loader2,
  FileCheck2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function ChatPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [notes, setNotes] = useState([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState([]);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadInitial = async () => {
    try {
      const [convRes, noteRes] = await Promise.all([
        api.get('/chat/conversations'),
        api.get('/notes'),
      ]);
      setConversations(convRes.data.data.conversations);
      setNotes(noteRes.data.data.notes.filter((n) => n.processingStatus === 'ready'));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const loadMessages = async (convId) => {
    setActiveConvId(convId);
    setError('');
    try {
      const res = await api.get(`/chat/conversations/${convId}/messages`);
      setMessages(res.data.data.messages);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setError('');
  };

  const handleDeleteConv = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/chat/conversations/${id}`);
      if (activeConvId === id) handleNewChat();
      await loadInitial();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleNoteFilter = (noteId) => {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId]
    );
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || sending) return;
    setError('');
    setSending(true);
    const qText = question.trim();
    setQuestion('');

    try {
      const res = await api.post('/chat/ask', {
        ...(activeConvId ? { conversationId: activeConvId } : {}),
        ...(selectedNoteIds.length ? { noteIds: selectedNoteIds } : {}),
        question: qText,
      });

      const { conversation, userMessage, assistantMessage } = res.data.data;
      if (!activeConvId) {
        setActiveConvId(conversation._id);
        await loadInitial();
      }
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to get AI response'));
      setQuestion(qText);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8.5rem)] min-h-[540px]">
      {/* Left: Conversations & Note Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col gap-4 overflow-hidden">
        <button
          onClick={handleNewChat}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition"
        >
          <Plus className="w-4 h-4" /> New Study Chat
        </button>

        <div className="flex-1 overflow-y-auto space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1 mb-1">
            Conversations
          </p>
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-400 px-1">No conversations yet.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c._id}
                onClick={() => loadMessages(c._id)}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl text-sm cursor-pointer transition ${
                  activeConvId === c._id
                    ? 'bg-brand-50 text-brand-700 font-medium'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{c.title}</span>
                <button
                  onClick={(e) => handleDeleteConv(c._id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-100 pt-3 max-h-48 overflow-y-auto">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Filter Specific Notes ({selectedNoteIds.length || 'All'})
          </p>
          <div className="space-y-1.5">
            {notes.map((n) => (
              <label key={n._id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedNoteIds.includes(n._id)}
                  onChange={() => toggleNoteFilter(n._id)}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="truncate">{n.title}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Chat Area */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900">Ask Your Study Notes</h3>
              <p className="text-sm text-slate-500">
                DARSH GPT retrieves relevant sections from your uploaded PDFs and TXT notes, cites page numbers, and tells you honestly if an answer isn&apos;t in your materials.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m._id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-navy-800 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-2 mb-1.5">
                      {m.grounded ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <FileCheck2 className="w-3 h-3" /> Grounded in Notes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Not Found in Uploaded Notes
                        </span>
                      )}
                    </div>
                  )}

                  <p className="whitespace-pre-wrap">{m.content}</p>

                  {m.citations?.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" /> Sources & Highlights
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {m.citations.map((cit, i) => (
                          <div key={i} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs">
                            <p className="font-semibold text-navy-900">
                              {cit.noteTitle} • Page {cit.pageNumber}
                            </p>
                            <p className="text-slate-600 mt-1 line-clamp-3">&ldquo;{cit.snippet}&rdquo;</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Retrieving notes and generating cited answer...
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleAsk} className="p-4 border-t border-slate-200 flex gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about your uploaded notes..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            type="submit"
            disabled={sending || !question.trim()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50 flex items-center gap-2 transition"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
}
