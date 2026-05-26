<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Admin Login - Expense AI</title>
    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @endif
</head>
<body class="min-h-screen bg-zinc-950 text-zinc-100">
    <main class="flex min-h-screen items-center justify-center px-6">
        <section class="w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
            <div class="mb-8">
                <p class="text-sm font-semibold text-emerald-400">Expense AI Admin</p>
                <h1 class="mt-2 text-2xl font-bold">Đăng nhập quản trị</h1>
                <p class="mt-2 text-sm text-zinc-400">Khu vực quản lý hệ thống, người dùng và dữ liệu đồng bộ.</p>
            </div>

            <form method="POST" action="{{ route('admin.login.store') }}" class="space-y-5">
                @csrf
                <label class="block">
                    <span class="text-sm font-medium text-zinc-300">Email</span>
                    <input name="email" type="email" value="{{ old('email') }}" required autofocus
                        class="mt-2 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500">
                </label>

                <label class="block">
                    <span class="text-sm font-medium text-zinc-300">Mật khẩu</span>
                    <input name="password" type="password" required
                        class="mt-2 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500">
                </label>

                @error('email')
                    <p class="rounded-md bg-red-950 px-3 py-2 text-sm text-red-200">{{ $message }}</p>
                @enderror

                <button class="w-full rounded-md bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-emerald-400">
                    Vào bảng điều khiển
                </button>
            </form>
        </section>
    </main>
</body>
</html>
