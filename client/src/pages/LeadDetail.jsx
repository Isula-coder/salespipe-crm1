import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { STATUSES, formatCurrency, formatDate, timeAgo } from '../api/constants';
import StatusBadge from '../components/StatusBadge';
import LeadForm from '../components/LeadForm';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

// Pipeline step order
const PIPELINE = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won'];

function PipelineTracker({ status }) {
  const isLost = status === 'Lost';
  const activeIdx = PIPELINE.indexOf(status);

  return (
    <div className="flex items-center gap-0">
      {PIPELINE.map((step, idx) => {
        const done    = !isLost && idx < activeIdx;
        const current = !isLost && idx === activeIdx;
        const future  = isLost || idx > activeIdx;

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            {/* Node */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                  done    ? 'bg-indigo-600 border-indigo-600 text-white' :
                  current ? 'bg-white border-indigo-600 text-indigo-600 ring-4 ring-indigo-100' :
                            'bg-white border-slate-300 text-slate-400'
                }`}
              >
                {done ? (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </div>
              <span className={`text-xs whitespace-nowrap font-medium ${
                current ? 'text-indigo-600' : done ? 'text-slate-600' : 'text-slate-400'
              }`}>
                {step}
              </span>
            </div>
            {/* Connector line */}
            {idx < PIPELINE.length - 1 && (
              <div className={`flex-1 h-0.5 mb-5 mx-1 ${
                done ? 'bg-indigo-600' : 'bg-slate-200'
              }`} />
            )}
          </div>
        );
      })}

      {/* Lost indicator */}
      {isLost && (
        <div className="flex flex-col items-center gap-1.5 ml-4">
          <div className="w-7 h-7 rounded-full bg-red-500 border-2 border-red-500 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <span className="text-xs font-medium text-red-500">Lost</span>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{label}</p>
      <p className="text-sm text-slate-800">{value || <span className="text-slate-400">—</span>}</p>
    </div>
  );
}

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lead, setLead]         = useState(null);
  const [notes, setNotes]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote]   = useState(false);
  const [deletingNote, setDeletingNote] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchLead = async () => {
    try {
      const [leadRes, notesRes] = await Promise.all([
        api.get(`/leads/${id}`),
        api.get(`/leads/${id}/notes`),
      ]);
      setLead(leadRes.data);
      setNotes(notesRes.data);
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error('Lead not found');
        navigate('/leads');
      } else {
        toast.error('Failed to load lead');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLead(); }, [id]);

  // Inline status change
  const handleStatusChange = async (newStatus) => {
    if (newStatus === lead.status) return;
    setUpdatingStatus(true);
    try {
      const res = await api.put(`/leads/${id}`, { ...lead, status: newStatus });
      setLead(res.data);
      toast.success(`Status updated to "${newStatus}"`);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setAddingNote(true);
    try {
      const res = await api.post(`/leads/${id}/notes`, { content: noteText });
      setNotes(prev => [res.data, ...prev]);
      setNoteText('');
      toast.success('Note added');
    } catch {
      toast.error('Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Delete this note?')) return;
    setDeletingNote(noteId);
    try {
      await api.delete(`/leads/${id}/notes/${noteId}`);
      setNotes(prev => prev.filter(n => n.id !== noteId));
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete note');
    } finally {
      setDeletingNote(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${lead.name}"?`)) return;
    try {
      await api.delete(`/leads/${id}`);
      toast.success('Lead deleted');
      navigate('/leads');
    } catch {
      toast.error('Failed to delete lead');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-96">
        <div className="w-7 h-7 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!lead) return null;

  return (
    <div className="p-8 max-w-5xl mx-auto">

      {/* Back + actions bar */}
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/leads"
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Leads
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit Lead
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      </div>

      {/* Lead header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-5">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg font-bold flex-shrink-0">
              {lead.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{lead.name}</h1>
              <p className="text-slate-500 text-sm">{lead.company || 'No company'}</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(lead.deal_value)}</p>
            <p className="text-xs text-slate-400 mt-0.5">Estimated deal value</p>
          </div>
        </div>

        {/* Pipeline tracker */}
        <div className="bg-slate-50 rounded-xl p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Sales Pipeline</p>
            <div className="flex items-center gap-2">
              <StatusBadge status={lead.status} />
              <select
                value={lead.status}
                onChange={e => handleStatusChange(e.target.value)}
                disabled={updatingStatus}
                className="text-xs border border-slate-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 disabled:opacity-60"
              >
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <PipelineTracker status={lead.status} />
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <InfoRow label="Email"        value={lead.email} />
          <InfoRow label="Phone"        value={lead.phone} />
          <InfoRow label="Lead Source"  value={lead.source} />
          <InfoRow label="Assigned To"  value={lead.assigned_name} />
          <InfoRow label="Created"      value={formatDate(lead.created_at)} />
          <InfoRow label="Last Updated" value={formatDate(lead.updated_at)} />
        </div>
      </div>

      {/* Notes section */}
      <div className="bg-white rounded-xl border border-slate-200">

        {/* Notes header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
            </svg>
            <h2 className="text-sm font-semibold text-slate-800">Notes</h2>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
              {notes.length}
            </span>
          </div>
        </div>

        {/* Add note form */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
          <form onSubmit={handleAddNote} className="flex gap-3">
            <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 flex gap-2">
              <textarea
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddNote(e); }}}
                placeholder="Add a note... (Enter to submit, Shift+Enter for new line)"
                rows={2}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none bg-white"
              />
              <button
                type="submit"
                disabled={!noteText.trim() || addingNote}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-medium rounded-lg transition-colors self-end flex items-center gap-1.5"
              >
                {addingNote ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                )}
                Add Note
              </button>
            </div>
          </form>
        </div>

        {/* Notes list */}
        <div className="divide-y divide-slate-100">
          {notes.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <svg className="w-8 h-8 text-slate-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              <p className="text-sm text-slate-400">No notes yet. Add the first one above.</p>
            </div>
          ) : (
            notes.map(note => (
              <div key={note.id} className="px-6 py-4 flex gap-3 group">
                <div className="w-8 h-8 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  {note.created_by_name?.charAt(0).toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        {note.created_by_name || 'Unknown'}
                      </span>
                      <span className="text-xs text-slate-400" title={formatDate(note.created_at)}>
                        {timeAgo(note.created_at)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteNote(note.id)}
                      disabled={deletingNote === note.id}
                      className="p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded"
                      title="Delete note"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{note.content}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit modal */}
      {showForm && (
        <LeadForm
          lead={lead}
          onClose={() => setShowForm(false)}
          onSave={(updated) => setLead(prev => ({ ...prev, ...updated }))}
        />
      )}
    </div>
  );
}
