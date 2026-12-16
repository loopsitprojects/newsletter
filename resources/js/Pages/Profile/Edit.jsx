import NewsletterLayout from '@/Layouts/NewsletterLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { Mail, ShieldCheck, Calendar, User as UserIcon, UserCog } from 'lucide-react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    const user = usePage().props.auth.user;
    const memberSince = user?.created_at
        ? new Date(user.created_at).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
          })
        : null;

    return (
        <NewsletterLayout header="User Profile & Account Settings">
            <Head title="User Profile - Email Marketing Hub" />

            <div className="space-y-6">
                {/* Users / User Profile Tabs */}
                <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <Link
                        href={route('users.index')}
                        className="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-50 dark:bg-slate-800/80 dark:border-transparent dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                    >
                        <UserCog className="h-3.5 w-3.5" />
                        <span>All Users</span>
                    </Link>

                    <Link
                        href={route('profile.edit')}
                        className="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                    >
                        <UserIcon className="h-3.5 w-3.5" />
                        <span>User Profile</span>
                    </Link>
                </div>

                {/* Profile Overview Banner */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-purple-600 flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-indigo-500/25 shrink-0">
                            {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="h-6 w-6" />}
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                {user?.name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                <span className="inline-flex items-center">
                                    <Mail className="h-3.5 w-3.5 mr-1.5 text-slate-400 dark:text-slate-500" />
                                    {user?.email}
                                </span>
                                {memberSince && (
                                    <span className="inline-flex items-center">
                                        <Calendar className="h-3.5 w-3.5 mr-1.5 text-slate-400 dark:text-slate-500" />
                                        Member since {memberSince}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center">
                        {user?.email_verified_at ? (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
                                <ShieldCheck className="h-3.5 w-3.5 mr-1.5" /> Verified Account
                            </span>
                        ) : (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20">
                                Verification Pending
                            </span>
                        )}
                    </div>
                </div>

                {/* Profile & Password Forms */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                        />
                    </div>

                    <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl">
                        <UpdatePasswordForm />
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="bg-white dark:bg-slate-900/80 border border-rose-200 dark:border-rose-500/20 rounded-2xl p-6 shadow-xl">
                    <DeleteUserForm className="max-w-2xl" />
                </div>
            </div>
        </NewsletterLayout>
    );
}
