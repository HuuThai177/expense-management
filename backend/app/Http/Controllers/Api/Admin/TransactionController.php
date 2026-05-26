<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(Transaction::query()
            ->with('user:id,name,email', 'category:id,name,type')
            ->when($request->query('type'), fn ($query, string $type) => $query->where('type', $type))
            ->latest('occurred_at')
            ->paginate((int) $request->query('per_page', 25)));
    }
}
