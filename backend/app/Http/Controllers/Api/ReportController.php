<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function financialSummary(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $today = CarbonImmutable::today();
        $weekStart = $today->subDays(6);
        $monthStart = $today->startOfMonth();

        $baseQuery = Transaction::query()
            ->where('user_id', $userId)
            ->whereNull('deleted_at');

        $totalIncome = (clone $baseQuery)->where('type', 'income')->sum('amount');
        $totalExpense = (clone $baseQuery)->where('type', 'expense')->sum('amount');
        $monthIncome = (clone $baseQuery)->where('type', 'income')->where('occurred_at', '>=', $monthStart)->sum('amount');
        $monthExpense = (clone $baseQuery)->where('type', 'expense')->where('occurred_at', '>=', $monthStart)->sum('amount');

        $dailyRows = (clone $baseQuery)
            ->selectRaw('DATE(occurred_at) as report_date')
            ->selectRaw("SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income")
            ->selectRaw("SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense")
            ->where('occurred_at', '>=', $weekStart)
            ->groupBy(DB::raw('DATE(occurred_at)'))
            ->orderBy('report_date')
            ->get()
            ->keyBy('report_date');

        $dailyTrend = collect(range(0, 6))->map(function (int $offset) use ($weekStart, $dailyRows) {
            $date = $weekStart->addDays($offset);
            $row = $dailyRows->get($date->toDateString());

            return [
                'date' => $date->toDateString(),
                'label' => $date->locale('vi')->isoFormat('dd'),
                'income' => (int) ($row?->income ?? 0),
                'expense' => (int) ($row?->expense ?? 0),
            ];
        })->values();

        $categoryBreakdown = Transaction::query()
            ->leftJoin('categories', 'categories.id', '=', 'transactions.category_id')
            ->selectRaw("COALESCE(categories.name, 'Chưa phân loại') as name")
            ->selectRaw("COALESCE(categories.icon, '•') as icon")
            ->selectRaw("COALESCE(categories.color, '#64748B') as color")
            ->selectRaw('SUM(transactions.amount) as amount')
            ->where('transactions.user_id', $userId)
            ->whereNull('transactions.deleted_at')
            ->where('transactions.type', 'expense')
            ->groupBy('name', 'icon', 'color')
            ->orderByDesc('amount')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'icon' => $row->icon,
                'color' => $row->color,
                'amount' => (int) $row->amount,
            ]);

        $recentTransactions = (clone $baseQuery)
            ->with('category:id,name,icon,color')
            ->latest('occurred_at')
            ->limit(5)
            ->get()
            ->map(fn (Transaction $transaction) => [
                'id' => (string) $transaction->client_id,
                'type' => $transaction->type,
                'amount' => $transaction->amount,
                'note' => $transaction->note,
                'source' => $transaction->source,
                'syncStatus' => 'synced',
                'occurredAt' => $transaction->occurred_at?->toISOString(),
                'categoryName' => $transaction->category?->name,
            ]);

        return response()->json([
            'data' => [
                'source' => 'api',
                'generatedAt' => now()->toISOString(),
                'totals' => [
                    'income' => (int) $totalIncome,
                    'expense' => (int) $totalExpense,
                    'balance' => (int) ($totalIncome - $totalExpense),
                    'monthIncome' => (int) $monthIncome,
                    'monthExpense' => (int) $monthExpense,
                    'monthBalance' => (int) ($monthIncome - $monthExpense),
                ],
                'dailyTrend' => $dailyTrend,
                'categoryBreakdown' => $categoryBreakdown,
                'recentTransactions' => $recentTransactions,
            ],
        ]);
    }
}
