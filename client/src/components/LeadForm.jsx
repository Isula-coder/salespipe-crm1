import { useState, useEffect } from 'react';
import api from '../api/client';
import { STATUSES, SOURCES } from '../api/constants';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  name: '', company: '', email: '', phone: '',
  source: '', assigned_to: '', status: 'New', deal_value: '',
};

export default function LeadForm({ lead, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);

  // Load users for assignment dropdown
  useEffect(() => {
    api.get('/auth/users').then(res => setUsers(res.data)).catch(() => {});
  }, []);

  // Pre-fill when editing
  useEffect(() => {
    if (lead) {
      setForm({
        name:        lead.name        || '',
        company:     lead.company     || '',
        email:       lead.email       || '',
        phone:       lead.phone       || '',
        source:      lead.source      || '',
        assigned_to: lead.assigned_to != null ? String(lead.assigned_to) : '',
        status:      lead.status      || 'New',
        deal_value:  lead.deal_value  != null ? String(lead.deal_value) : '',
      });
    }
  }, [lead]);

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Lead name is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null,
        deal_value:  form.deal_value  ? parseFloat(form.deal_value) : 0,
      };

      let res;
      if (lead) {
        res = await api.put(`/leads/${lead.id}`, payload);
        toast.success('Lead updated');
      } else {
        res = await api.post('/leads', payload);
        toast.success('Lead created');
      }

      onSave(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save lead');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = `
    w-full px-3 py-2 text-sm border border-slate-300 rounded-lg
    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
    bg-white transition-shadow
  `;

  const labelClass = 'block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide';

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            {lead ? 'Edit Lead' : 'New Lead'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5">
          <div className="grid grid-cols-2 gap-4">

            {/* Name */}
            <div className="col-span-2">
              <label className={labelClass}>Lead Name *</label>
              <input type="text" value={form.name} onChange={set('name')}
                className={inputClass} placeholder="Full name" required />
            </div>

            {/* Company */}
            <div className="col-span-2">
              <label className={labelClass}>Company</label>
              <input type="text" value={form.company} onChange={set('company')}
                className={inputClass} placeholder="Company name" />
            </div>

            {/* Email */}
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" value={form.email} onChange={set('email')}
                className={inputClass} placeholder="email@company.com" />
            </div>

            {/* Phone */}
            <div>
              <label className={labelClass}>Phone</label>
              <input type="tel" value={form.phone} onChange={set('phone')}
                className={inputClass} placeholder="+1-555-0000" />
            </div>

            {/* Source */}
            <div>
              <label className={labelClass}>Lead Source</label>
              <select value={form.source} onChange={set('source')} className={inputClass}>
                <option value="">Select source</option>
                {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className={labelClass}>Status</label>
              <select value={form.status} onChange={set('status')} className={inputClass}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Assigned To */}
            <div>
              <label className={labelClass}>Assigned To</label>
              <select value={form.assigned_to} onChange={set('assigned_to')} className={inputClass}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>

            {/* Deal Value */}
            <div>
              <label className={labelClass}>Deal Value ($)</label>
              <input type="number" value={form.deal_value} onChange={set('deal_value')}
                className={inputClass} placeholder="0" min="0" step="100" />
            </div>

          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 rounded-lg transition-colors flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              lead ? 'Save Changes' : 'Create Lead'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
