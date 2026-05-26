<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Device;
use App\Models\SyncBatch;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function __invoke(): View
    {
        $income = Transaction::query()->where('type', 'income')->sum('amount');
        $expense = Transaction::query()->where('type', 'expense')->sum('amount');

        return view('admin.dashboard', [
            'stats' => [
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
            'recentTransactions' => Transaction::query()
                ->with('user', 'category')
                ->latest('occurred_at')
                ->limit(8)
                ->get(),
            'recentUsers' => User::query()->latest()->limit(6)->get(),
        ]);
    }
}
