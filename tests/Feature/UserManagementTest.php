<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_user_management(): void
    {
        $this->get(route('users.index'))->assertRedirect(route('login'));
        $this->post(route('users.store'), [])->assertRedirect(route('login'));
    }

    public function test_users_index_displays_paginated_and_filtered_users(): void
    {
        $admin = User::factory()->create([
            'name' => 'Primary Admin',
            'email' => 'admin@example.com',
        ]);

        User::factory()->create([
            'name' => 'Verified Editor',
            'email' => 'editor@example.com',
            'email_verified_at' => now(),
        ]);

        User::factory()->unverified()->create([
            'name' => 'Pending Member',
            'email' => 'pending@example.com',
        ]);

        $this->actingAs($admin)
            ->get(route('users.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Users/Index')
                ->where('users.total', 3)
                ->has('users.data', 3)
            );

        $this->actingAs($admin)
            ->get(route('users.index', ['search' => 'editor', 'status' => 'verified']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Users/Index')
                ->where('users.total', 1)
                ->where('users.data.0.email', 'editor@example.com')
            );

        $this->actingAs($admin)
            ->get(route('users.index', ['status' => 'unverified']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Users/Index')
                ->where('users.total', 1)
                ->where('users.data.0.email', 'pending@example.com')
            );
    }

    public function test_authenticated_user_can_create_a_user(): void
    {
        $admin = User::factory()->create();

        $response = $this->actingAs($admin)
            ->from(route('users.index'))
            ->post(route('users.store'), [
                'name' => 'New Manager',
                'email' => 'Manager@Example.com',
                'password' => 'secret-password-123',
                'password_confirmation' => 'secret-password-123',
            ]);

        $response->assertRedirect(route('users.index'))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', 'User created successfully.');

        $created = User::where('email', 'manager@example.com')->first();

        $this->assertNotNull($created);
        $this->assertSame('New Manager', $created->name);
        $this->assertNotNull($created->email_verified_at);
        $this->assertTrue(Hash::check('secret-password-123', $created->password));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'user.created',
        ]);

        // Creating with is_verified = false leaves email_verified_at null
        $this->actingAs($admin)
            ->from(route('users.index'))
            ->post(route('users.store'), [
                'name' => 'Unverified Manager',
                'email' => 'unverified@example.com',
                'password' => 'secret-password-123',
                'password_confirmation' => 'secret-password-123',
                'is_verified' => false,
            ])
            ->assertRedirect(route('users.index'))
            ->assertSessionHasNoErrors();

        $this->assertNull(User::where('email', 'unverified@example.com')->first()?->email_verified_at);
    }

    public function test_create_user_validates_unique_email_and_password_confirmation(): void
    {
        $admin = User::factory()->create(['email' => 'taken@example.com']);

        $response = $this->actingAs($admin)
            ->from(route('users.index'))
            ->post(route('users.store'), [
                'name' => 'Duplicate',
                'email' => 'taken@example.com',
                'password' => 'password123',
                'password_confirmation' => 'mismatch123',
            ]);

        $response->assertRedirect(route('users.index'))
            ->assertSessionHasErrors(['email', 'password']);
    }

    public function test_authenticated_user_can_update_user_with_and_without_password(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'old@example.com',
            'email_verified_at' => now(),
            'password' => Hash::make('original-pass'),
        ]);

        // Update name only without changing email or password
        $this->actingAs($admin)
            ->from(route('users.index'))
            ->put(route('users.update', $target), [
                'name' => 'Updated Name',
                'email' => 'old@example.com',
                'password' => '',
                'password_confirmation' => '',
            ])
            ->assertRedirect(route('users.index'))
            ->assertSessionHasNoErrors();

        $target->refresh();
        $this->assertSame('Updated Name', $target->name);
        $this->assertNotNull($target->email_verified_at);
        $this->assertTrue(Hash::check('original-pass', $target->password));

        // Update email and password
        $this->actingAs($admin)
            ->from(route('users.index'))
            ->put(route('users.update', $target), [
                'name' => 'Updated Name',
                'email' => 'new@example.com',
                'password' => 'new-secret-pass',
                'password_confirmation' => 'new-secret-pass',
            ])
            ->assertRedirect(route('users.index'))
            ->assertSessionHasNoErrors();

        $target->refresh();
        $this->assertSame('new@example.com', $target->email);
        $this->assertNull($target->email_verified_at);
        $this->assertTrue(Hash::check('new-secret-pass', $target->password));
    }

    public function test_authenticated_user_can_delete_another_user_but_not_themselves(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->create();

        // Self deletion blocked
        $this->actingAs($admin)
            ->from(route('users.index'))
            ->delete(route('users.destroy', $admin))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('error');

        $this->assertNotNull($admin->fresh());

        // Deleting another user succeeds
        $this->actingAs($admin)
            ->from(route('users.index'))
            ->delete(route('users.destroy', $target))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success', 'User deleted successfully.');

        $this->assertNull($target->fresh());
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'user.deleted',
        ]);
    }

    public function test_authenticated_user_can_toggle_user_verification_status(): void
    {
        $admin = User::factory()->create();
        $target = User::factory()->unverified()->create();

        $this->actingAs($admin)
            ->from(route('users.index'))
            ->post(route('users.toggle-verification', $target))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success', 'User marked as verified.');

        $this->assertNotNull($target->fresh()->email_verified_at);

        $this->actingAs($admin)
            ->from(route('users.index'))
            ->post(route('users.toggle-verification', $target))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success', 'User marked as unverified.');

        $this->assertNull($target->fresh()->email_verified_at);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'user.verification_toggled',
        ]);
    }
}
