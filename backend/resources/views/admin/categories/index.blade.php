@extends('admin.layout')

@section('title', 'Quản lý danh mục')
@section('eyebrow', 'Categories')

@section('content')
    <div class="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900">
        <table class="w-full text-left text-sm">
            <thead class="text-xs uppercase text-zinc-500">
                <tr>
                    <th class="px-5 py-3">ID</th>
                    <th class="px-5 py-3">Tên</th>
                    <th class="px-5 py-3">Loại</th>
                    <th class="px-5 py-3">User</th>
                    <th class="px-5 py-3">Màu</th>
                    <th class="px-5 py-3">Thứ tự</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-zinc-800">
                @foreach ($categories as $category)
                    <tr>
                        <td class="px-5 py-4 text-zinc-500">#{{ $category->id }}</td>
                        <td class="px-5 py-4 font-semibold">{{ $category->icon }} {{ $category->name }}</td>
                        <td class="px-5 py-4">{{ $category->type ?? 'both' }}</td>
                        <td class="px-5 py-4 text-zinc-400">{{ $category->user?->email ?? 'N/A' }}</td>
                        <td class="px-5 py-4"><span class="inline-block h-4 w-10 rounded" style="background: {{ $category->color ?? '#3f3f46' }}"></span></td>
                        <td class="px-5 py-4 text-zinc-400">{{ $category->sort_order }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="mt-5">{{ $categories->links() }}</div>
@endsection
