<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Device;
use App\Models\SyncBatch;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class SystemController extends Controller
{
    public function stats(): JsonResponse
    {
        $income = Transaction::query()->where('type', 'income')->sum('amount');
        $expense = Transaction::query()->where('type', 'expense')->sum('amount');

        return response()->json([
            'data' => [
                'users' => User::query()->count(),
                'admins' => User::query()->where('is_admin', true)->count(),
                'transactions' => Transaction::query()->count(),
                'categories' => Category::query()->count(),
                'devices' => Device::query()->count(),
                'sync_batches' => SyncBatch::query()->count(),
                'income' => $income,
                'expense' => $expense,
                'net' => $income - $expense,
            ],
        ]);
    }
}
