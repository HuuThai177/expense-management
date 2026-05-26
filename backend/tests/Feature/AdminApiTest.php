<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_read_system_stats(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonStructure(['data' => ['users', 'transactions', 'income', 'expense', 'net']]);
    }

    public function test_normal_user_cannot_read_admin_stats(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => false]));

        $this->getJson('/api/admin/stats')->assertForbidden();
    }
}
