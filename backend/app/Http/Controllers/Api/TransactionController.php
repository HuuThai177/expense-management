<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $transactions = Transaction::query()
            ->where('user_id', $request->user()->id)
            ->when($request->query('include_deleted'), fn ($query) => $query->withTrashed())
            ->latest('occurred_at')
            ->paginate((int) $request->query('per_page', 50));

        return response()->json($transactions);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);

        $userId = $request->user()->id;

        $transaction = Transaction::query()->updateOrCreate(
            ['user_id' => $userId, 'client_id' => $data['client_id']],
            [...$data, 'user_id' => $userId],
        );

        return response()->json(['data' => $transaction], 201);
    }

    public function update(Request $request, Transaction $transaction): JsonResponse
    {
        abort_unless($transaction->user_id === $request->user()->id, 404);

        $transaction->update($this->validatedData($request, partial: true));

        return response()->json(['data' => $transaction->refresh()]);
    }

    public function destroy(Transaction $transaction): JsonResponse
    {
        abort_unless($transaction->user_id === request()->user()->id, 404);

        $transaction->delete();

        return response()->json(['data' => $transaction->refresh()]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedData(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'client_id' => [$required, 'uuid'],
            'type' => [$required, Rule::in(['income', 'expense'])],
            'amount' => [$required, 'integer', 'min:1'],
            'currency' => ['nullable', 'string', 'size:3'],
            'note' => ['nullable', 'string'],
            'source' => ['nullable', Rule::in(['camera', 'quick_action', 'manual', 'sync'])],
            'detected_confidence' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'occurred_at' => [$required, 'date'],
            'client_created_at' => ['nullable', 'date'],
            'client_updated_at' => ['nullable', 'date'],
        ]);
    }
}
