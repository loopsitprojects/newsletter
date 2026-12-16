import React from 'react';
import { Link } from '@inertiajs/react';

export default function Pagination({
    pagination,
    links: rawLinks,
    from: rawFrom,
    to: rawTo,
    total: rawTotal,
    label = 'items',
    className = '',
}) {
    const links = pagination?.links || rawLinks || [];
    const from = pagination?.from ?? rawFrom ?? 0;
    const to = pagination?.to ?? rawTo ?? 0;
    const total = pagination?.total ?? rawTotal ?? 0;

    if (!total || total === 0) {
        return null;
    }

    return (
        <div className={`p-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 ${className}`}>
            <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{from}</span> to{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">{to}</span> of{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{total}</span> {label}
            </div>

            {links.length > 3 ? (
                <div className="flex flex-wrap items-center justify-center gap-1">
                    {links.map((link, idx) => {
                        const isActive = link.active;
                        const isClickable = Boolean(link.url);

                        if (!isClickable) {
                            return (
                                <span
                                    key={idx}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 dark:text-slate-600 bg-slate-100 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/60 cursor-not-allowed select-none"
                                />
                            );
                        }

                        return (
                            <Link
                                key={idx}
                                href={link.url}
                                preserveScroll
                                preserveState
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition border ${
                                    isActive
                                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30 font-bold'
                                        : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700 dark:border-slate-700/60'
                                }`}
                            />
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
}
