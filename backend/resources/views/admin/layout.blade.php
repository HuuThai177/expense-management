<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Admin') - Expense AI</title>
    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @endif
</head>
<body class="bg-zinc-950 text-zinc-100">
    <div class="min-h-screen lg:flex">
        <aside class="border-b border-zinc-800 bg-zinc-900 lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:border-b-0 lg:border-r">
            <div class="flex h-16 items-center justify-between px-6">
                <div>
                    <p class="text-xs font-bold uppercase text-emerald-400">Expense AI</p>
                    <p class="text-lg font-black">System Admin</p>
                </div>
            </div>

            @php
                $nav = [
                    ['label' => 'Tổng quan', 'route' => 'admin.dashboard', 'icon' => '⌂'],
                    ['label' => 'Người dùng', 'route' => 'admin.users.index', 'icon' => '◎'],
                    ['label' => 'Giao dịch', 'route' => 'admin.transactions.index', 'icon' => '⇄'],
                    ['label' => 'Danh mục', 'route' => 'admin.categories.index', 'icon' => '◇'],
                ];
            @endphp

            <nav class="space-y-1 px-3 pb-4">
                @foreach ($nav as $item)
                    <a href="{{ route($item['route']) }}"
                       class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold {{ request()->routeIs($item['route']) ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-300 hover:bg-zinc-800 hover:text-white' }}">
                        <span class="grid h-7 w-7 place-items-center rounded bg-zinc-800 text-xs {{ request()->routeIs($item['route']) ? 'bg-emerald-600 text-white' : '' }}">{{ $item['icon'] }}</span>
                        {{ $item['label'] }}
                    </a>
                @endforeach
            </nav>

            <div class="border-t border-zinc-800 p-4">
                <p class="text-xs text-zinc-500">Đăng nhập với</p>
                <p class="truncate text-sm font-semibold">{{ auth()->user()->email }}</p>
                <form method="POST" action="{{ route('admin.logout') }}" class="mt-3">
                    @csrf
                    <button class="rounded-md border border-zinc-700 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800">Đăng xuất</button>
                </form>
            </div>
        </aside>

        <main class="lg:ml-72 lg:flex-1">
            <header class="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur">
                <p class="text-xs font-bold uppercase text-zinc-500">@yield('eyebrow', 'Quản trị')</p>
                <h1 class="mt-1 text-2xl font-black">@yield('title')</h1>
            </header>

            <section class="p-6">
                @if (session('status'))
                    <div class="mb-5 rounded-md border border-emerald-800 bg-emerald-950 px-4 py-3 text-sm text-emerald-100">
                        {{ session('status') }}
                    </div>
                @endif

                @yield('content')
            </section>
        </main>
    </div>
</body>
</html>
