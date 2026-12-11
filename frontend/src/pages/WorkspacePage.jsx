import { useEffect, useState } from 'react';
import {
  FolderPlus,
  Upload,
  Search,
  FileText,
  Trash2,
  Eye,
  Edit3,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';

export default function WorkspacePage() {
  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New subject form
  const [newSubject, setNewSubject] = useState({ name: '', description: '', color: '#7c3aed' });
  const [creatingSubject, setCreatingSubject] = useState(false);

  // Upload form
  const [uploadForm, setUploadForm] = useState({ subjectId: '', title: '', file: null });
  const [uploading, setUploading] = useState(false);

  // Preview modal
  const [previewNote, setPreviewNote] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [subRes, noteRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/notes', {
          params: {
            ...(selectedSubject ? { subjectId: selectedSubject } : {}),
            ...(search ? { search } : {}),
          },
        }),
      ]);
      const subs = subRes.data.data.subjects;
      setSubjects(subs);
      setNotes(noteRes.data.data.notes);
      if (!uploadForm.subjectId && subs.length > 0) {
        setUploadForm((f) => ({ ...f, subjectId: subs[0]._id }));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load workspace'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSubject]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreatingSubject(true);
    try {
      await api.post('/subjects', newSubject);
      setNewSubject({ name: '', description: '', color: '#7c3aed' });
      setSuccess('Subject created');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreatingSubject(false);
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Delete this subject and all its notes?')) return;
    try {
      await api.delete(`/subjects/${id}`);
      if (selectedSubject === id) setSelectedSubject('');
      setSuccess('Subject deleted');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.file || !uploadForm.subjectId) {
      setError('Select a subject and a PDF or TXT file');
      return;
    }
    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('subjectId', uploadForm.subjectId);
      if (uploadForm.title) formData.append('title', uploadForm.title);
      formData.append('file', uploadForm.file);

      await api.post('/notes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadForm((f) => ({ ...f, title: '', file: null }));
      setSuccess('Note uploaded and processed successfully');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (noteId) => {
    try {
      const res = await api.get(`/notes/${noteId}`);
      setPreviewNote(res.data.data.note);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRename = async (note) => {
    const newTitle = window.prompt('Enter new note title:', note.title);
    if (!newTitle || !newTitle.trim() || newTitle.trim() === note.title) return;
    try {
      await api.patch(`/notes/${note._id}`, { title: newTitle.trim() });
      setSuccess('Note renamed');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Delete this note and its indexed vectors?')) return;
    try {
      await api.delete(`/notes/${id}`);
      setSuccess('Note deleted');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Subjects & Upload */}
        <div className="space-y-6">
          <form onSubmit={handleCreateSubject} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-navy-900 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-brand-600" /> Create Subject
            </h2>
            <input
              type="text"
              required
              placeholder="e.g., Operating Systems"
              value={newSubject.name}
              onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Short description (optional)"
              value={newSubject.description}
              onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={creatingSubject}
              className="w-full py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition"
            >
              {creatingSubject ? 'Creating...' : 'Add Subject'}
            </button>
          </form>

          <form onSubmit={handleUpload} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-navy-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-brand-600" /> Upload Study Material
            </h2>
            <select
              required
              value={uploadForm.subjectId}
              onChange={(e) => setUploadForm({ ...uploadForm, subjectId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">Select subject...</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Note title (defaults to filename)"
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
            />
            <button
              type="submit"
              disabled={uploading || subjects.length === 0}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-navy-800 to-brand-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2 transition"
            >
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              {uploading ? 'Extracting & Indexing...' : 'Upload PDF / TXT'}
            </button>
          </form>
        </div>

        {/* Right: Subject Filter Pills & Notes List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 justify-between">
            <form onSubmit={handleSearch} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search notes by title or content..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition"
              >
                Search
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedSubject('')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                selectedSubject === ''
                  ? 'bg-navy-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Subjects ({notes.length})
            </button>
            {subjects.map((s) => (
              <div key={s._id} className="inline-flex items-center gap-1">
                <button
                  onClick={() => setSelectedSubject(s._id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedSubject === s._id
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.name} ({s.noteCount || 0})
                </button>
                <button
                  onClick={() => handleDeleteSubject(s._id)}
                  className="p-1 text-slate-400 hover:text-rose-600"
                  title="Delete subject"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
            </div>
          ) : notes.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-dashed border-slate-300 text-center text-slate-500 text-sm">
              No study notes yet. Create a subject and upload a PDF or TXT file to begin.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {notes.map((note) => (
                <div
                  key={note._id}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                        <h3 className="font-semibold text-sm text-navy-900 truncate">{note.title}</h3>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                          note.processingStatus === 'ready'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {note.processingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {note.subjectId?.name || 'Subject'} • {note.fileType.toUpperCase()} • {note.pageCount} pg • {note.chunkCount} chunks
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handlePreview(note._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      onClick={() => handleRename(note)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Rename
                    </button>
                    <button
                      onClick={() => handleDeleteNote(note._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {previewNote && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-navy-900">{previewNote.title}</h3>
                <p className="text-xs text-slate-500">
                  {previewNote.originalFileName} • {previewNote.pageCount} pages
                </p>
              </div>
              <button
                onClick={() => setPreviewNote(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {previewNote.extractedText || 'No extracted text available.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
