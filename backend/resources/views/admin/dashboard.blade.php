@extends('admin.layout')

@section('title', 'Tổng quan hệ thống')
@section('eyebrow', 'Dashboard')

@section('content')
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        @foreach ([
            ['label' => 'Người dùng', 'value' => number_format($stats['users']), 'hint' => $stats['admins'].' admin'],
            ['label' => 'Giao dịch', 'value' => number_format($stats['transactions']), 'hint' => $stats['categories'].' danh mục'],
            ['label' => 'Thiết bị', 'value' => number_format($stats['devices']), 'hint' => $stats['sync_batches'].' batch sync'],
            ['label' => 'Số dư ròng', 'value' => number_format($stats['net']).' đ', 'hint' => 'Thu '.number_format($stats['income']).' đ'],
        ] as $card)
            <article class="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
                <p class="text-xs font-bold uppercase text-zinc-500">{{ $card['label'] }}</p>
                <p class="mt-3 text-3xl font-black">{{ $card['value'] }}</p>
                <p class="mt-2 text-sm text-zinc-400">{{ $card['hint'] }}</p>
            </article>
        @endforeach
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <section class="rounded-lg border border-zinc-800 bg-zinc-900">
            <div class="border-b border-zinc-800 px-5 py-4">
                <h2 class="font-bold">Giao dịch gần đây</h2>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                    <thead class="text-xs uppercase text-zinc-500">
                        <tr>
                            <th class="px-5 py-3">Người dùng</th>
                            <th class="px-5 py-3">Loại</th>
                            <th class="px-5 py-3">Số tiền</th>
                            <th class="px-5 py-3">Nguồn</th>
                            <th class="px-5 py-3">Thời điểm</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-zinc-800">
                        @forelse ($recentTransactions as $transaction)
                            <tr>
                                <td class="px-5 py-3">{{ $transaction->user?->email ?? 'N/A' }}</td>
                                <td class="px-5 py-3">
                                    <span class="rounded px-2 py-1 text-xs font-bold {{ $transaction->type === 'income' ? 'bg-emerald-950 text-emerald-300' : 'bg-red-950 text-red-300' }}">
                                        {{ $transaction->type }}
                                    </span>
                                </td>
                                <td class="px-5 py-3 font-bold">{{ number_format($transaction->amount) }} đ</td>
                                <td class="px-5 py-3 text-zinc-400">{{ $transaction->source }}</td>
                                <td class="px-5 py-3 text-zinc-400">{{ $transaction->occurred_at?->format('d/m/Y H:i') }}</td>
                            </tr>
                        @empty
                            <tr><td colspan="5" class="px-5 py-8 text-center text-zinc-500">Chưa có giao dịch.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </section>

        <section class="rounded-lg border border-zinc-800 bg-zinc-900">
            <div class="border-b border-zinc-800 px-5 py-4">
                <h2 class="font-bold">Người dùng mới</h2>
            </div>
            <div class="divide-y divide-zinc-800">
                @forelse ($recentUsers as $user)
                    <div class="px-5 py-4">
                        <p class="font-semibold">{{ $user->name }}</p>
                        <p class="text-sm text-zinc-400">{{ $user->email }}</p>
                    </div>
                @empty
                    <p class="px-5 py-8 text-center text-zinc-500">Chưa có người dùng.</p>
                @endforelse
            </div>
        </section>
    </div>
@endsection
