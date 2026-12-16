import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import NewsletterLayout from '@/Layouts/NewsletterLayout';
import Pagination from '@/Components/Pagination';
import {
    UserCog,
    User,
    Search,
    Plus,
    Edit,
    Trash2,
    X,
    ShieldCheck,
    Clock,
} from 'lucide-react';

export default function UsersIndex({ users, filters }) {
    const currentUser = usePage().props.auth.user;

    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const createForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        is_verified: true,
    });

    const editForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        is_verified: true,
    });

    const handleFilter = (e) => {
        e.preventDefault();
        router.get(route('users.index'), { search, status }, { preserveState: true });
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatus('all');
        router.get(route('users.index'));
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post(route('users.store'), {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (user) => {
        setSelectedUser(user);
        editForm.clearErrors();
        editForm.setData({
            name: user.name,
            email: user.email,
            password: '',
            password_confirmation: '',
            is_verified: Boolean(user.email_verified_at),
        });
        setIsEditModalOpen(true);
    };

    const handleToggleVerification = (user) => {
        router.post(route('users.toggle-verification', user.id), {}, { preserveScroll: true });
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        editForm.put(route('users.update', selectedUser.id), {
            onSuccess: () => {
                setIsEditModalOpen(false);
                setSelectedUser(null);
                editForm.reset('password', 'password_confirmation');
            },
        });
    };

    const handleDelete = (user) => {
        if (user.id === currentUser?.id) {
            return;
        }

        if (confirm(`Are you sure you want to delete user ${user.email}?`)) {
            router.delete(route('users.destroy', user.id));
        }
    };

    return (
        <NewsletterLayout header="User Management">
            <Head title="Users - Email Marketing Hub" />

            <div className="space-y-6">
                {/* Users / User Profile Tabs */}
                <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <Link
                        href={route('users.index')}
                        className="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                    >
                        <UserCog className="h-3.5 w-3.5" />
                        <span>All Users</span>
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-700/60 dark:bg-slate-900/60 font-semibold">
                            {users.total}
                        </span>
                    </Link>

                    <Link
                        href={route('profile.edit')}
                        className="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-50 dark:bg-slate-800/80 dark:border-transparent dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                    >
                        <User className="h-3.5 w-3.5" />
                        <span>User Profile</span>
                    </Link>
                </div>

                {/* Top Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">System Users</h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Total {users.total} registered administrator account{users.total === 1 ? '' : 's'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            createForm.clearErrors();
                            setIsCreateModalOpen(true);
                        }}
                        className="inline-flex items-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/20 transition"
                    >
                        <Plus className="h-4 w-4 mr-1.5" /> Add User
                    </button>
                </div>

                {/* Search & Filter Bar */}
                <form
                    onSubmit={handleFilter}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none flex flex-col md:flex-row gap-4"
                >
                    <div className="flex-1 relative">
                        <Search className="h-4 w-4 absolute left-3.5 top-3 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-800/60 dark:border-slate-700/60 rounded-xl text-sm dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="bg-slate-50 border border-slate-300 text-slate-700 dark:bg-slate-800/60 dark:border-slate-700/60 rounded-xl px-3 py-2 text-xs dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                        >
                            <option value="all">All Statuses</option>
                            <option value="verified">Verified</option>
                            <option value="unverified">Pending Verification</option>
                        </select>

                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-600/30 dark:hover:bg-indigo-600/50 dark:text-indigo-300 text-xs font-semibold dark:border-indigo-500/30 transition"
                        >
                            Apply Filter
                        </button>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="px-3 py-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-400 text-xs dark:hover:text-white transition"
                        >
                            Reset
                        </button>
                    </div>
                </form>

                {/* Users Table */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                    <th className="py-4 px-6">User</th>
                                    <th className="py-4 px-6">Verification</th>
                                    <th className="py-4 px-6">Joined Date</th>
                                    <th className="py-4 px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                                {users.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-8 text-center text-slate-500">
                                            No users match the selected criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    users.data.map((user) => {
                                        const isCurrentUser = user.id === currentUser?.id;
                                        return (
                                            <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 dark:bg-indigo-600/20 dark:border-indigo-500/30 flex items-center justify-center font-bold text-xs dark:text-indigo-300 shrink-0">
                                                            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                                                <span>{user.name}</span>
                                                                {isCurrentUser && (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30">
                                                                        You
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleVerification(user)}
                                                        title={
                                                            user.email_verified_at
                                                                ? 'Click to mark as unverified'
                                                                : 'Click to mark as verified'
                                                        }
                                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition ${
                                                            user.email_verified_at
                                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 dark:hover:bg-emerald-500/20'
                                                                : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20 dark:hover:bg-amber-500/20'
                                                        }`}
                                                    >
                                                        {user.email_verified_at ? (
                                                            <>
                                                                <ShieldCheck className="h-3 w-3 mr-1" /> Verified
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clock className="h-3 w-3 mr-1" /> Pending
                                                            </>
                                                        )}
                                                    </button>
                                                </td>
                                                <td className="py-4 px-6 text-xs text-slate-500 dark:text-slate-400">
                                                    {new Date(user.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <div className="flex items-center justify-end space-x-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(user)}
                                                            title="Edit user"
                                                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-white transition"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(user)}
                                                            disabled={isCurrentUser}
                                                            title={
                                                                isCurrentUser
                                                                    ? 'Use User Profile to delete your own account'
                                                                    : 'Delete user'
                                                            }
                                                            className={`p-1.5 rounded-lg transition ${
                                                                isCurrentUser
                                                                    ? 'bg-slate-100 text-slate-400 dark:bg-slate-800/50 dark:text-slate-600 cursor-not-allowed'
                                                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:text-rose-400'
                                                            }`}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination pagination={users} label="users" />
                </div>
            </div>

            {/* Create User Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Add New User</h3>
                            <button
                                type="button"
                                onClick={() => setIsCreateModalOpen(false)}
                                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Jane Doe"
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {createForm.errors.name && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{createForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                                <input
                                    type="email"
                                    required
                                    placeholder="jane@example.com"
                                    value={createForm.data.email}
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {createForm.errors.email && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{createForm.errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password *</label>
                                <input
                                    type="password"
                                    required
                                    value={createForm.data.password}
                                    onChange={(e) => createForm.setData('password', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {createForm.errors.password && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{createForm.errors.password}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    Confirm Password *
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={createForm.data.password_confirmation}
                                    onChange={(e) => createForm.setData('password_confirmation', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <label className="flex items-center space-x-2.5 pt-1 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={createForm.data.is_verified}
                                    onChange={(e) => createForm.setData('is_verified', e.target.checked)}
                                    className="rounded bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                    Mark account as verified immediately
                                </span>
                            </label>

                            <div className="flex justify-end space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-xs font-semibold dark:hover:bg-slate-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Creating...' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit User Modal */}
            {isEditModalOpen && selectedUser && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Edit User</h3>
                            <button
                                type="button"
                                onClick={() => setIsEditModalOpen(false)}
                                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {editForm.errors.name && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{editForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                                <input
                                    type="email"
                                    required
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {editForm.errors.email && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{editForm.errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    New Password <span className="text-slate-400 dark:text-slate-500 font-normal">(leave blank to keep current)</span>
                                </label>
                                <input
                                    type="password"
                                    value={editForm.data.password}
                                    onChange={(e) => editForm.setData('password', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                                {editForm.errors.password && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">{editForm.errors.password}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    Confirm New Password
                                </label>
                                <input
                                    type="password"
                                    value={editForm.data.password_confirmation}
                                    onChange={(e) => editForm.setData('password_confirmation', e.target.value)}
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <label className="flex items-center space-x-2.5 pt-1 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={editForm.data.is_verified}
                                    onChange={(e) => editForm.setData('is_verified', e.target.checked)}
                                    className="rounded bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                    Email verified
                                </span>
                            </label>

                            <div className="flex justify-end space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-xs font-semibold dark:hover:bg-slate-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 disabled:opacity-50"
                                >
                                    {editForm.processing ? 'Updating...' : 'Update User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </NewsletterLayout>
    );
}
