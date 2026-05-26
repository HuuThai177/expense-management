<?php

namespace Tests\Feature;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SyncApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_pushes_offline_transactions_by_client_id(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $clientId = '4f47f5ec-67d8-46de-8ce4-4a8475b2f205';

        $response = $this->postJson('/api/sync/push', [
            'batch_uuid' => 'fb9c04fb-7646-4531-a675-ac8bb652da03',
            'transactions' => [
                [
                    'client_id' => $clientId,
                    'type' => 'expense',
                    'amount' => 50000,
                    'currency' => 'VND',
                    'note' => 'Coffee',
                    'source' => 'quick_action',
                    'occurred_at' => '2026-05-23T08:15:00+07:00',
                    'client_created_at' => '2026-05-23T08:15:00+07:00',
                    'client_updated_at' => '2026-05-23T08:15:00+07:00',
                ],
            ],
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.transactions.0.client_id', $clientId);

        $this->assertSame(
            50000,
            Transaction::query()->where('client_id', $clientId)->value('amount'),
        );
    }
}
