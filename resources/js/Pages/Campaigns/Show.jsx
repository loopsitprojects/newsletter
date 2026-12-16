import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import NewsletterLayout from '@/Layouts/NewsletterLayout';
import Pagination from '@/Components/Pagination';
import {
    Send,
    Eye,
    MousePointer,
    UserX,
    ArrowLeft,
    Clock,
    Play,
    CheckCircle2,
    Layers,
    AlertCircle,
    RotateCcw,
    Copy,
    BookmarkPlus,
    Search,
    X,
} from 'lucide-react';

export default function CampaignsShow({ campaign, logs, filters = {} }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || 'all');
    const [perPage, setPerPage] = useState(filters?.per_page || 25);

    const isFiltered = Boolean(search || (status && status !== 'all') || Number(perPage) !== 25);

    const applyFilters = (newFilters = {}) => {
        const queryParams = {
            search: newFilters.search !== undefined ? newFilters.search : search,
            status: newFilters.status !== undefined ? newFilters.status : status,
            per_page: newFilters.per_page !== undefined ? newFilters.per_page : perPage,
        };

        const cleaned = {};
        if (queryParams.search && queryParams.search.trim()) cleaned.search = queryParams.search.trim();
        if (queryParams.status && queryParams.status !== 'all') cleaned.status = queryParams.status;
        if (queryParams.per_page && Number(queryParams.per_page) !== 25) cleaned.per_page = queryParams.per_page;

        router.get(route('campaigns.show', campaign.id), cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handleStatusChange = (newStatus) => {
        setStatus(newStatus);
        applyFilters({ status: newStatus });
    };

    const handlePerPageChange = (newPerPage) => {
        setPerPage(newPerPage);
        applyFilters({ per_page: newPerPage });
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatus('all');
        setPerPage(25);
        router.get(route('campaigns.show', campaign.id), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };
    const openRate = campaign.sent_count > 0 ? Math.round((campaign.open_count / campaign.sent_count) * 1000) / 10 : 0;
    const clickRate = campaign.sent_count > 0 ? Math.round((campaign.click_count / campaign.sent_count) * 1000) / 10 : 0;
    const queuedCount = campaign.queued_count || 0;
    const failedCount = campaign.failed_count || 0;

    const handleProcessBatch = () => {
        if (confirm('Process the next batch of 50 emails now?')) {
            router.post(route('campaigns.process-batch', campaign.id));
        }
    };

    const handleRetryFailed = () => {
        if (confirm(`Retry sending emails to ${failedCount} failed recipient(s)?`)) {
            router.post(route('campaigns.retry-failed', campaign.id));
        }
    };

    return (
        <NewsletterLayout header="Campaign Performance Report">
            <Head title={`${campaign.title} Report - Email Marketing Hub`} />

            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                        <Link href={route('campaigns.index')} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 dark:border-transparent dark:bg-slate-800 dark:text-slate-400 dark:hover:text-white">
                            <ArrowLeft className="h-5 w-5" />
                        </Link>
                        <div>
                            <div className="flex items-center space-x-2">
                                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{campaign.title}</h1>
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                                    campaign.status === 'sent'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                                        : campaign.status === 'sending'
                                        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20'
                                        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
                                }`}>
                                    {campaign.status}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Subject: {campaign.subject}</p>
                        </div>
                    </div>

                    {/* Header Action Buttons */}
                    <div className="flex items-center space-x-2.5">
                        <button
                            type="button"
                            onClick={() => {
                                if (confirm('Duplicate this campaign into a new editable draft?')) {
                                    router.post(route('campaigns.duplicate', campaign.id));
                                }
                            }}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-semibold text-xs dark:border-slate-700 transition"
                            title="Duplicate this campaign into a new draft"
                        >
                            <Copy className="h-4 w-4" />
                            <span>Duplicate</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                const name = prompt('Enter a name for the new template:', `${campaign.title} Template`);
                                if (name && name.trim()) {
                                    router.post(route('campaigns.save-as-template', campaign.id), {
                                        name: name.trim(),
                                    });
                                }
                            }}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 dark:text-emerald-300 font-semibold text-xs dark:border-emerald-500/40 transition"
                            title="Save this campaign's design & content as a reusable template"
                        >
                            <BookmarkPlus className="h-4 w-4" />
                            <span>Save as Template</span>
                        </button>

                        {failedCount > 0 && (
                            <button
                                onClick={handleRetryFailed}
                                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition shadow-lg shadow-rose-600/20"
                            >
                                <RotateCcw className="h-4 w-4" />
                                <span>Retry Failed ({failedCount})</span>
                            </button>
                        )}
                        {queuedCount > 0 && (
                            <button
                                onClick={handleProcessBatch}
                                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/20"
                            >
                                <Play className="h-4 w-4 fill-white" />
                                <span>Process Next Batch (50 Emails)</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Failed Deliveries Banner */}
                {failedCount > 0 && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-3">
                            <div className="p-2 rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                                <AlertCircle className="h-5 w-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-rose-800 dark:text-rose-200">
                                    {failedCount} {failedCount === 1 ? 'recipient failed' : 'recipients failed'} delivery
                                </h4>
                                <p className="text-xs text-rose-700/90 dark:text-rose-300/80">
                                    Check failure error details below in the delivery logs. You can retry sending to failed recipients at any time.
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={handleRetryFailed}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1.5 transition"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Retry Failed Now</span>
                        </button>
                    </div>
                )}

                {/* Automated Hourly Queue Banner */}
                {queuedCount > 0 && (
                    <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 dark:bg-indigo-500/10 dark:border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-3">
                            <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                                <Clock className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="flex items-center space-x-2">
                                    <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-200">
                                        {queuedCount} {queuedCount === 1 ? 'email' : 'emails'} queued &middot; Sending 50 emails per hour automatically
                                    </h4>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-600/30 dark:text-indigo-300 dark:border-indigo-500/30">
                                        Auto-Throttled
                                    </span>
                                </div>
                                <p className="text-xs text-indigo-700 dark:text-indigo-300/80 mt-0.5">
                                    {campaign.next_batch_at && new Date(campaign.next_batch_at) > new Date() ? (
                                        <>
                                            Next automated batch of 50 scheduled for{' '}
                                            <strong className="text-indigo-950 dark:text-white font-semibold">{new Date(campaign.next_batch_at).toLocaleTimeString()}</strong>.
                                            Remaining {queuedCount} emails will continue sending automatically each hour.
                                        </>
                                    ) : (
                                        <>
                                            Automated delivery scheduled in batches of 50 per hour. The next batch is processing automatically via cron/queue worker.
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                            <button
                                onClick={handleProcessBatch}
                                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-1.5 transition shadow-lg shadow-indigo-600/20"
                                title="Skip waiting and send the next 50 queued emails immediately"
                            >
                                <Play className="h-3.5 w-3.5 fill-white" />
                                <span>Process 50 Now</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sent</span>
                            <Send className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">{campaign.sent_count.toLocaleString()}</div>
                        <span className="text-[10px] text-slate-500">Recipients reached</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">In Queue</span>
                            <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="mt-3 text-2xl font-black text-sky-600 dark:text-sky-400">{queuedCount.toLocaleString()}</div>
                        <span className="text-[10px] text-slate-500">Waiting for delivery</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Open Rate</span>
                            <Eye className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="mt-3 text-2xl font-black text-emerald-600 dark:text-emerald-400">{openRate}%</div>
                        <span className="text-[10px] text-slate-500">{campaign.open_count} total opens</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Click Rate</span>
                            <MousePointer className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="mt-3 text-2xl font-black text-amber-600 dark:text-amber-400">{clickRate}%</div>
                        <span className="text-[10px] text-slate-500">{campaign.click_count} link clicks</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Unsubscribes</span>
                            <UserX className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                        </div>
                        <div className="mt-3 text-2xl font-black text-rose-600 dark:text-rose-400">{campaign.unsubscribe_count}</div>
                        <span className="text-[10px] text-slate-500">Opted out after campaign</span>
                    </div>
                </div>

                {/* Recipient Tracking Table & Controls */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
                    <div className="p-6 border-b border-slate-200 dark:border-slate-800/80 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center space-x-2.5">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Subscriber Delivery & Activity Logs</h3>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20">
                                        {logs.total || 0} total recipients
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Real-time delivery status, opens, and link clicks per subscriber</p>
                            </div>

                            {/* Per page selector */}
                            <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
                                <span>Show</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => handlePerPageChange(Number(e.target.value))}
                                    className="bg-slate-50 border border-slate-300 text-slate-700 dark:bg-slate-800/80 dark:border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                    <option value={15}>15 per page</option>
                                    <option value={25}>25 per page</option>
                                    <option value={50}>50 per page</option>
                                    <option value={100}>100 per page</option>
                                </select>
                            </div>
                        </div>

                        {/* Search and Status Filters Bar */}
                        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 pt-1">
                            <div className="flex-1 relative">
                                <Search className="h-4 w-4 absolute left-3.5 top-2.5 text-slate-400 dark:text-slate-500" />
                                <input
                                    type="text"
                                    placeholder="Search recipient email or name..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-800/60 dark:border-slate-700/60 rounded-xl text-xs dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            applyFilters({ search: '' });
                                        }}
                                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <select
                                    value={status}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    className="bg-slate-50 border border-slate-300 text-slate-700 dark:bg-slate-800/60 dark:border-slate-700/60 rounded-xl px-3 py-2 text-xs dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="sent">Sent</option>
                                    <option value="queued">Queued</option>
                                    <option value="failed">Failed</option>
                                    <option value="opened">Opened</option>
                                    <option value="clicked">Clicked</option>
                                </select>

                                <button
                                    type="submit"
                                    className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-600/30 dark:hover:bg-indigo-600/50 dark:text-indigo-300 text-xs font-semibold dark:border-indigo-500/30 transition"
                                >
                                    Filter
                                </button>

                                {isFiltered && (
                                    <button
                                        type="button"
                                        onClick={handleResetFilters}
                                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-white text-xs transition"
                                    >
                                        Reset
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                    <th className="py-3 px-4">Recipient</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Sent At</th>
                                    <th className="py-3 px-4">Opened At</th>
                                    <th className="py-3 px-4">Clicked At</th>
                                    <th className="py-3 px-4">IP Address</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                                {logs.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="py-12 text-center text-slate-500">
                                            {isFiltered ? (
                                                <div className="space-y-2">
                                                    <p className="text-slate-500 dark:text-slate-400 font-medium">No recipients found matching your filter criteria.</p>
                                                    <button
                                                        type="button"
                                                        onClick={handleResetFilters}
                                                        className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 underline font-semibold"
                                                    >
                                                        Clear filters and show all recipients
                                                    </button>
                                                </div>
                                            ) : (
                                                'No delivery logs recorded yet.'
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    logs.data.map((log) => (
                                        <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                                            <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                                                <div>{log.subscriber?.email || 'Unknown recipient'}</div>
                                                {(log.subscriber?.first_name || log.subscriber?.last_name) && (
                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                                                        {[log.subscriber?.first_name, log.subscriber?.last_name].filter(Boolean).join(' ')}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                    log.status === 'sent'
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                                        : log.status === 'queued'
                                                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400'
                                                        : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                                                }`}>
                                                    {log.status}
                                                </span>
                                                {log.status === 'failed' && log.user_agent && (
                                                    <p className="text-[10px] text-rose-700 dark:text-rose-400/90 mt-1 max-w-xs break-words font-mono bg-rose-50 dark:bg-rose-950/40 p-1.5 rounded border border-rose-200 dark:border-rose-900/30" title={log.user_agent}>
                                                        {log.user_agent}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">{log.sent_at ? new Date(log.sent_at).toLocaleString() : '-'}</td>
                                            <td className="py-3 px-4 text-xs">
                                                {log.opened_at ? (
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{new Date(log.opened_at).toLocaleTimeString()}</span>
                                                ) : (
                                                    <span className="text-slate-400 dark:text-slate-600">Unopened</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-xs">
                                                {log.clicked_at ? (
                                                    <span className="text-amber-600 dark:text-amber-400 font-semibold">{new Date(log.clicked_at).toLocaleTimeString()}</span>
                                                ) : (
                                                    <span className="text-slate-400 dark:text-slate-600">No clicks</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-xs font-mono text-slate-500">{log.ip_address || '127.0.0.1'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <Pagination pagination={logs} label="recipients" />
                </div>
            </div>
        </NewsletterLayout>
    );
}
