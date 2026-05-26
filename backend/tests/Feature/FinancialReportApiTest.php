<?php

namespace Tests\Feature;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinancialReportApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_read_own_financial_summary(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Transaction::query()->create([
            'user_id' => $user->id,
            'client_id' => '40e2ef22-c352-4962-ab3e-c9199c4f4f4f',
            'type' => 'income',
            'amount' => 500000,
            'source' => 'manual',
            'occurred_at' => now(),
        ]);

        Transaction::query()->create([
            'user_id' => $user->id,
            'client_id' => '5a98f755-9f21-4f0c-a6fb-cbe95865c5bd',
            'type' => 'expense',
            'amount' => 120000,
            'source' => 'manual',
            'occurred_at' => now(),
        ]);

        $this->getJson('/api/reports/financial-summary')
            ->assertOk()
            ->assertJsonPath('data.totals.income', 500000)
            ->assertJsonPath('data.totals.expense', 120000)
            ->assertJsonPath('data.totals.balance', 380000);
    }
}
