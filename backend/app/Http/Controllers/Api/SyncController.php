<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\SyncBatch;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SyncController extends Controller
{
    public function pull(Request $request): JsonResponse
    {
        $since = $request->query('since');
        $userId = $request->user()->id;

        $categories = Category::withTrashed()
            ->where('user_id', $userId)
            ->when($since, fn ($query) => $query->where('updated_at', '>', $since))
            ->orderBy('updated_at')
            ->get();

        $transactions = Transaction::withTrashed()
            ->with('category:id,client_id')
            ->where('user_id', $userId)
            ->when($since, fn ($query) => $query->where('updated_at', '>', $since))
            ->orderBy('updated_at')
            ->get()
            ->map(function (Transaction $transaction) {
                return [
                    'id' => $transaction->id,
                    'category_id' => $transaction->category_id,
                    'category_client_id' => $transaction->category?->client_id,
                    'client_id' => $transaction->client_id,
                    'type' => $transaction->type,
                    'amount' => $transaction->amount,
                    'currency' => $transaction->currency,
                    'note' => $transaction->note,
                    'source' => $transaction->source,
                    'detected_confidence' => $transaction->detected_confidence,
                    'occurred_at' => $transaction->occurred_at?->toISOString(),
                    'created_at' => $transaction->created_at?->toISOString(),
                    'updated_at' => $transaction->updated_at?->toISOString(),
                    'deleted_at' => $transaction->deleted_at?->toISOString(),
                ];
            });

        return response()->json([
            'data' => [
                'categories' => $categories,
                'transactions' => $transactions,
            ],
            'next_cursor' => now()->toISOString(),
        ]);
    }

    public function push(Request $request): JsonResponse
    {
        $data = $request->validate([
            'batch_uuid' => ['nullable', 'uuid'],
            'categories' => ['array'],
            'categories.*.client_id' => ['required', 'uuid'],
            'categories.*.type' => ['nullable', Rule::in(['income', 'expense'])],
            'categories.*.name' => ['required_without:categories.*.deleted_at', 'string', 'max:255'],
            'categories.*.icon' => ['nullable', 'string', 'max:64'],
            'categories.*.color' => ['nullable', 'string', 'max:16'],
            'categories.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'categories.*.deleted_at' => ['nullable', 'date'],
            'categories.*.client_created_at' => ['nullable', 'date'],
            'categories.*.client_updated_at' => ['nullable', 'date'],
            'transactions' => ['array'],
            'transactions.*.client_id' => ['required', 'uuid'],
            'transactions.*.category_client_id' => ['nullable', 'uuid'],
            'transactions.*.type' => ['required_without:transactions.*.deleted_at', Rule::in(['income', 'expense'])],
            'transactions.*.amount' => ['required_without:transactions.*.deleted_at', 'integer', 'min:1'],
            'transactions.*.currency' => ['nullable', 'string', 'size:3'],
            'transactions.*.note' => ['nullable', 'string'],
            'transactions.*.source' => ['nullable', Rule::in(['camera', 'quick_action', 'manual', 'sync'])],
            'transactions.*.detected_confidence' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'transactions.*.occurred_at' => ['required_without:transactions.*.deleted_at', 'date'],
            'transactions.*.deleted_at' => ['nullable', 'date'],
            'transactions.*.client_created_at' => ['nullable', 'date'],
            'transactions.*.client_updated_at' => ['nullable', 'date'],
        ]);

        $synced = [
            'categories' => [],
            'transactions' => [],
        ];

        $userId = $request->user()->id;

        foreach ($data['categories'] ?? [] as $payload) {
            $category = Category::withTrashed()->updateOrCreate(
                ['user_id' => $userId, 'client_id' => $payload['client_id']],
                collect($payload)->except('deleted_at')->merge(['user_id' => $userId])->all(),
            );

            $payload['deleted_at'] ?? null ? $category->delete() : $category->restore();
            $synced['categories'][] = $this->syncMap($category->refresh());
        }

        foreach ($data['transactions'] ?? [] as $payload) {
            $categoryId = null;

            if (! empty($payload['category_client_id'])) {
                $categoryId = Category::withTrashed()
                    ->where('user_id', $userId)
                    ->where('client_id', $payload['category_client_id'])
                    ->value('id');
            }

            $transactionData = collect($payload)
                ->except(['category_client_id', 'deleted_at'])
                ->merge(['category_id' => $categoryId])
                ->all();

            $transaction = Transaction::withTrashed()->updateOrCreate(
                ['user_id' => $userId, 'client_id' => $payload['client_id']],
                [...$transactionData, 'user_id' => $userId],
            );

            $payload['deleted_at'] ?? null ? $transaction->delete() : $transaction->restore();
            $synced['transactions'][] = $this->syncMap($transaction->refresh());
        }

        SyncBatch::query()->create([
            'user_id' => $userId,
            'batch_uuid' => $data['batch_uuid'] ?? (string) Str::uuid(),
            'pushed_count' => count($synced['categories']) + count($synced['transactions']),
        ]);

        return response()->json([
            'data' => $synced,
            'next_cursor' => now()->toISOString(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function syncMap(Category|Transaction $model): array
    {
        return [
            'client_id' => $model->client_id,
            'server_id' => $model->id,
            'updated_at' => $model->updated_at?->toISOString(),
            'deleted_at' => $model->deleted_at?->toISOString(),
        ];
    }
}
