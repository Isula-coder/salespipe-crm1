import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { STATUSES, SOURCES, formatCurrency, formatDate } from '../api/constants';
import StatusBadge from '../components/StatusBadge';
import LeadForm from '../components/LeadForm';
import toast from 'react-hot-toast';

function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function Leads() {
  const [leads, setLeads]       = useState([]);
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Filters
  const [search, setSearch]       = useState('');
  const [status, setStatus]       = useState('');
  const [source, setSource]       = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [sort, setSort]           = useState('created_at');
  const [order, setOrder]         = useState('desc');

  const debouncedSearch = useDebounce(search);

  const fetchLeads = useCallback(() => {
    const params = {};
    if (debouncedSearch) params.search     = debouncedSearch;
    if (status)           params.status     = status;
    if (source)           params.source     = source;
    if (assignedTo)       params.assigned_to = assignedTo;
    params.sort  = sort;
    params.order = order;

    setLoading(true);
    api.get('/leads', { params })
      .then(res => setLeads(res.data))
      .catch(() => toast.error('Failed to load leads'))
      .finally(() => setLoading(false));
  }, [debouncedSearch, status, source, assignedTo, sort, order]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  useEffect(() => {
    api.get('/auth/users').then(res => setUsers(res.data)).catch(() => {});
  }, []);

  const handleSort = (col) => {
    if (sort === col) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSort(col); setOrder('desc'); }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Delete "${lead.name}"? This cannot be undone.`)) return;
    setDeleting(lead.id);
    try {
      await api.delete(`/leads/${lead.id}`);
      toast.success('Lead deleted');
      setLeads(prev => prev.filter(l => l.id !== lead.id));
    } catch {
      toast.error('Failed to delete lead');
    } finally {
      setDeleting(null);
    }
  };

  const handleSave = (saved) => {
    setLeads(prev => {
      const idx = prev.findIndex(l => l.id === saved.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], ...saved };
        return updated;
      }
      return [saved, ...prev];
    });
  };

  // Bonus: CSV export
  const exportCSV = () => {
    const headers = ['Name','Company','Email','Phone','Source','Status','Deal Value','Assigned To','Created'];
    const rows = leads.map(l => [
      l.name, l.company || '', l.email || '', l.phone || '',
      l.source || '', l.status, l.deal_value,
      l.assigned_name || '', formatDate(l.created_at),
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'leads.csv'; a.click();
    URL.revokeObjectURL(url);
    toast.success('Leads exported');
  };

  const SortIcon = ({ col }) => {
    if (sort !== col) return <span className="text-slate-300 ml-1">↕</span>;
    return <span className="text-indigo-600 ml-1">{order === 'asc' ? '↑' : '↓'}</span>;
  };

  const selectClass = `
    text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white
    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
    text-slate-700
  `;

  return (
    <div className="p-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {loading ? 'Loading...' : `${leads.length} lead${leads.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            disabled={leads.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" />
            </svg>
            Export CSV
          </button>
          <button
            onClick={() => { setEditLead(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        {/* Search */}
        <div className="relative flex-1 min-w-52">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, company, email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              ✕
            </button>
          )}
        </div>

        {/* Status filter */}
        <select value={status} onChange={e => setStatus(e.target.value)} className={selectClass}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Source filter */}
        <select value={source} onChange={e => setSource(e.target.value)} className={selectClass}>
          <option value="">All Sources</option>
          {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Assigned to filter */}
        <select value={assignedTo} onChange={e => setAssignedTo(e.target.value)} className={selectClass}>
          <option value="">All Reps</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>

        {/* Clear filters */}
        {(status || source || assignedTo || search) && (
          <button
            onClick={() => { setStatus(''); setSource(''); setAssignedTo(''); setSearch(''); }}
            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium px-3 py-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <button onClick={() => handleSort('name')} className="flex items-center hover:text-slate-700">
                    Lead / Company <SortIcon col="name" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Contact</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <button onClick={() => handleSort('status')} className="flex items-center hover:text-slate-700">
                    Status <SortIcon col="status" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Assigned To</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <button onClick={() => handleSort('deal_value')} className="flex items-center ml-auto hover:text-slate-700">
                    Deal Value <SortIcon col="deal_value" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <button onClick={() => handleSort('created_at')} className="flex items-center hover:text-slate-700">
                    Created <SortIcon col="created_at" />
                  </button>
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="flex items-center justify-center gap-2 text-slate-400">
                      <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                      Loading leads...
                    </div>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <p className="text-sm font-medium">No leads found</p>
                      <p className="text-xs">Try adjusting your filters or create a new lead</p>
                    </div>
                  </td>
                </tr>
              ) : (
                leads.map(lead => (
                  <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link to={`/leads/${lead.id}`} className="block">
                        <p className="font-medium text-slate-900 hover:text-indigo-600 transition-colors">
                          {lead.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{lead.company || '—'}</p>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-600 text-xs">{lead.email || '—'}</p>
                      <p className="text-slate-400 text-xs mt-0.5">{lead.phone || ''}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-slate-500">{lead.source || '—'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={lead.status} size="sm" />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-slate-600">{lead.assigned_name || 'Unassigned'}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="text-sm font-semibold text-slate-800">
                        {formatCurrency(lead.deal_value)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-slate-400">{formatDate(lead.created_at)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <Link
                          to={`/leads/${lead.id}`}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </Link>
                        <button
                          onClick={() => { setEditLead(lead); setShowForm(true); }}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(lead)}
                          disabled={deleting === lead.id}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer count */}
        {!loading && leads.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
            <p className="text-xs text-slate-400">
              Showing {leads.length} lead{leads.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>

      {/* Lead Form Modal */}
      {showForm && (
        <LeadForm
          lead={editLead}
          onClose={() => { setShowForm(false); setEditLead(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
