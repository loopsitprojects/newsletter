import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export default function DeleteUserForm({ className = '' }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);

        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-4 ${className}`}>
            <header className="flex items-start space-x-3">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Delete Account
                    </h2>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Once your account is deleted, all of its resources and data
                        will be permanently deleted. Before deleting your account,
                        please download any data or information that you wish to
                        retain.
                    </p>
                </div>
            </header>

            <div className="pt-1">
                <button
                    type="button"
                    onClick={confirmUserDeletion}
                    className="inline-flex items-center px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold shadow-lg shadow-rose-600/20 transition"
                >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete Account
                </button>
            </div>

            {confirmingUserDeletion && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                Delete your account?
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={deleteUser} className="space-y-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                Once your account is deleted, all of its resources and
                                data will be permanently deleted. Please enter your
                                password to confirm you would like to permanently delete
                                your account.
                            </p>

                            <div>
                                <label
                                    htmlFor="delete_account_password"
                                    className="sr-only"
                                >
                                    Password
                                </label>

                                <input
                                    id="delete_account_password"
                                    type="password"
                                    name="password"
                                    ref={passwordInput}
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    autoFocus
                                    placeholder="Enter your password to confirm"
                                    className="w-full bg-white border border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition"
                                />

                                {errors.password && (
                                    <p className="text-xs text-rose-500 dark:text-rose-400 mt-1">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-xs font-semibold dark:hover:bg-slate-700 transition"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition disabled:opacity-50"
                                >
                                    {processing ? 'Deleting...' : 'Delete Account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}
