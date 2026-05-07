import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { formatCurrency, formatDate } from '../api/constants';
import StatusBadge from '../components/StatusBadge';

function StatCard({ label, value, sub, color = 'indigo', icon }) {
  const colors = {
    indigo: 'from-indigo-500 to-indigo-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber:   'from-amber-500 to-amber-600',
    red:     'from-red-500 to-red-600',
    purple:  'from-purple-500 to-purple-600',
    blue:    'from-blue-500 to-blue-600',
    orange:  'from-orange-500 to-orange-600',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colors[color]} flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-0.5 leading-none">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

const ICONS = {
  total: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  new: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  ),
  qualified: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  won: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  ),
  lost: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  pipeline: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  won_value: (
    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
    </svg>
  ),
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard')
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-96">
        <div className="w-7 h-7 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-slate-500">Failed to load dashboard.</div>;
  }

  const { stats, recentLeads, leadsBySource, leadsByRep } = data;

  const winRate = stats.total_leads > 0
    ? Math.round((stats.won_leads / stats.total_leads) * 100)
    : 0;

  return (
    <div className="p-8 max-w-7xl mx-auto">

      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Sales pipeline overview</p>
      </div>

      {/* Stat cards row 1 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Leads"     value={stats.total_leads}            icon={ICONS.total}    color="indigo" />
        <StatCard label="New Leads"       value={stats.new_leads}              icon={ICONS.new}      color="blue" />
        <StatCard label="Qualified"       value={stats.qualified_leads}        icon={ICONS.qualified} color="purple" />
        <StatCard label="Won"             value={stats.won_leads}
          sub={`Win rate: ${winRate}%`}  icon={ICONS.won}      color="emerald" />
      </div>

      {/* Stat cards row 2 */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <StatCard label="Lost"            value={stats.lost_leads}             icon={ICONS.lost}     color="red" />
        <StatCard label="Total Pipeline"  value={formatCurrency(stats.total_deal_value)}
          sub="Estimated deal value"      icon={ICONS.pipeline} color="amber" />
        <StatCard label="Revenue Won"     value={formatCurrency(stats.won_deal_value)}
          sub="Closed deals"             icon={ICONS.won_value} color="emerald" />
      </div>

      {/* Bottom section: 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Leads — takes 2 cols */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Recent Leads</h2>
            <Link to="/leads" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentLeads.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-400 text-center">No leads yet.</p>
            ) : (
              recentLeads.map(lead => (
                <Link
                  key={lead.id}
                  to={`/leads/${lead.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {lead.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{lead.name}</p>
                    <p className="text-xs text-slate-400 truncate">{lead.company || '—'}</p>
                  </div>
                  <StatusBadge status={lead.status} size="sm" />
                  <p className="text-sm font-semibold text-slate-700 w-20 text-right flex-shrink-0">
                    {formatCurrency(lead.deal_value)}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Right column: source + rep breakdown */}
        <div className="space-y-6">

          {/* Leads by Source */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-800">Leads by Source</h2>
            </div>
            <div className="px-5 py-4 space-y-3">
              {leadsBySource.length === 0 ? (
                <p className="text-sm text-slate-400">No data</p>
              ) : (
                leadsBySource.map(({ source, count }) => {
                  const pct = stats.total_leads > 0 ? Math.round((count / stats.total_leads) * 100) : 0;
                  return (
                    <div key={source}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 font-medium">{source}</span>
                        <span className="text-slate-400">{count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Leads by Rep */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-800">Top Sales Reps</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {leadsByRep.filter(r => r.lead_count > 0).map(rep => (
                <div key={rep.name} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-7 h-7 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {rep.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">{rep.name}</p>
                    <p className="text-xs text-slate-400">{rep.lead_count} leads</p>
                  </div>
                  <p className="text-xs font-semibold text-emerald-600">{formatCurrency(rep.pipeline_value)}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
