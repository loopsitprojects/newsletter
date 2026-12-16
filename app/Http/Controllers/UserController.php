<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $query = User::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            if ($request->status === 'verified') {
                $query->whereNotNull('email_verified_at');
            } elseif ($request->status === 'unverified') {
                $query->whereNull('email_verified_at');
            }
        }

        $users = $query->orderBy('created_at', 'desc')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Users/Index', [
            'users' => $users,
            'filters' => $request->only(['search', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->normalizeEmail($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'is_verified' => ['nullable', 'boolean'],
        ]);

        $user = new User([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        if ($request->boolean('is_verified', true)) {
            $user->email_verified_at = now();
        }

        $user->save();

        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => 'user.created',
            'description' => "Created user account {$user->email}",
            'properties' => ['target_user_id' => $user->id],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', 'User created successfully.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $this->normalizeEmail($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($user->id),
            ],
            'password' => ['nullable', 'confirmed', Password::defaults()],
            'is_verified' => ['nullable', 'boolean'],
        ]);

        $user->fill([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        $emailChanged = $user->isDirty('email');

        if ($request->has('is_verified')) {
            if ($request->boolean('is_verified')) {
                $user->email_verified_at = $emailChanged ? now() : ($user->email_verified_at ?? now());
            } else {
                $user->email_verified_at = null;
            }
        } elseif ($emailChanged) {
            $user->email_verified_at = null;
        }

        if ($request->filled('password')) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => 'user.updated',
            'description' => "Updated user account {$user->email}",
            'properties' => ['target_user_id' => $user->id],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', 'User updated successfully.');
    }

    public function toggleVerification(Request $request, User $user): RedirectResponse
    {
        $isNowVerified = $user->email_verified_at === null;
        $user->email_verified_at = $isNowVerified ? now() : null;
        $user->save();

        $status = $isNowVerified ? 'verified' : 'unverified';

        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => 'user.verification_toggled',
            'description' => "Marked user {$user->email} as {$status}",
            'properties' => ['target_user_id' => $user->id, 'verified' => $isNowVerified],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', "User marked as {$status}.");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'You cannot delete your own active account from here.');
        }

        $email = $user->email;
        $targetUserId = $user->id;
        $user->delete();

        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => 'user.deleted',
            'description' => "Deleted user account {$email}",
            'properties' => ['target_user_id' => $targetUserId],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', 'User deleted successfully.');
    }

    private function normalizeEmail(Request $request): void
    {
        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => Str::lower(trim($request->input('email'))),
            ]);
        }
    }
}
