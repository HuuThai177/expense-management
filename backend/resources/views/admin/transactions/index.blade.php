@extends('admin.layout')

@section('title', 'Quản lý giao dịch')
@section('eyebrow', 'Transactions')

@section('content')
    <div class="mb-5 flex gap-2">
        <a href="{{ route('admin.transactions.index') }}" class="rounded-md px-3 py-2 text-sm font-bold {{ request('type') ? 'border border-zinc-700' : 'bg-emerald-500 text-zinc-950' }}">Tất cả</a>
        <a href="{{ route('admin.transactions.index', ['type' => 'income']) }}" class="rounded-md px-3 py-2 text-sm font-bold {{ request('type') === 'income' ? 'bg-emerald-500 text-zinc-950' : 'border border-zinc-700' }}">Thu</a>
        <a href="{{ route('admin.transactions.index', ['type' => 'expense']) }}" class="rounded-md px-3 py-2 text-sm font-bold {{ request('type') === 'expense' ? 'bg-emerald-500 text-zinc-950' : 'border border-zinc-700' }}">Chi</a>
    </div>

    <div class="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900">
        <table class="w-full text-left text-sm">
            <thead class="text-xs uppercase text-zinc-500">
                <tr>
                    <th class="px-5 py-3">ID</th>
                    <th class="px-5 py-3">User</th>
                    <th class="px-5 py-3">Loại</th>
                    <th class="px-5 py-3">Số tiền</th>
                    <th class="px-5 py-3">Danh mục</th>
                    <th class="px-5 py-3">Nguồn</th>
                    <th class="px-5 py-3">Thời điểm</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-zinc-800">
                @foreach ($transactions as $transaction)
                    <tr>
                        <td class="px-5 py-4 text-zinc-500">#{{ $transaction->id }}</td>
                        <td class="px-5 py-4">{{ $transaction->user?->email ?? 'N/A' }}</td>
                        <td class="px-5 py-4">{{ $transaction->type }}</td>
                        <td class="px-5 py-4 font-bold">{{ number_format($transaction->amount) }} đ</td>
                        <td class="px-5 py-4 text-zinc-400">{{ $transaction->category?->name ?? '-' }}</td>
                        <td class="px-5 py-4 text-zinc-400">{{ $transaction->source }}</td>
                        <td class="px-5 py-4 text-zinc-400">{{ $transaction->occurred_at?->format('d/m/Y H:i') }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="mt-5">{{ $transactions->links() }}</div>
@endsection
