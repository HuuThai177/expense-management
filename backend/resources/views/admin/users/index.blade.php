@extends('admin.layout')

@section('title', 'Quản lý người dùng')
@section('eyebrow', 'Users')

@section('content')
    <form class="mb-5 flex gap-3">
        <input name="q" value="{{ request('q') }}" placeholder="Tìm theo tên hoặc email"
            class="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-emerald-500">
        <button class="rounded-md bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950">Tìm</button>
    </form>

    <div class="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900">
        <table class="w-full text-left text-sm">
            <thead class="text-xs uppercase text-zinc-500">
                <tr>
                    <th class="px-5 py-3">ID</th>
                    <th class="px-5 py-3">Thông tin</th>
                    <th class="px-5 py-3">Admin</th>
                    <th class="px-5 py-3">Ngày tạo</th>
                    <th class="px-5 py-3">Cập nhật</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-zinc-800">
                @foreach ($users as $user)
                    <tr>
                        <td class="px-5 py-4 text-zinc-500">#{{ $user->id }}</td>
                        <td class="px-5 py-4">
                            <form id="user-{{ $user->id }}" method="POST" action="{{ route('admin.users.update', $user) }}" class="grid gap-2 md:grid-cols-2">
                                @csrf
                                @method('PATCH')
                                <input name="name" value="{{ $user->name }}" class="rounded border border-zinc-700 bg-zinc-950 px-2 py-1">
                                <input name="email" value="{{ $user->email }}" class="rounded border border-zinc-700 bg-zinc-950 px-2 py-1">
                            </form>
                        </td>
                        <td class="px-5 py-4">
                            <label class="inline-flex items-center gap-2 text-sm">
                                <input form="user-{{ $user->id }}" name="is_admin" type="checkbox" value="1" @checked($user->is_admin)>
                                Admin
                            </label>
                        </td>
                        <td class="px-5 py-4 text-zinc-400">{{ $user->created_at?->format('d/m/Y') }}</td>
                        <td class="px-5 py-4">
                            <button form="user-{{ $user->id }}" class="rounded-md border border-zinc-700 px-3 py-2 text-xs font-bold hover:bg-zinc-800">
                                Lưu
                            </button>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="mt-5">{{ $users->links() }}</div>
@endsection
