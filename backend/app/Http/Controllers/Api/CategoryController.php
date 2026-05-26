<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $userId = request()->user()->id;

        return response()->json([
            'data' => Category::query()
                ->where('user_id', $userId)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_id' => ['required', 'uuid'],
            'type' => ['nullable', Rule::in(['income', 'expense'])],
            'name' => ['required', 'string', 'max:255'],
            'icon' => ['nullable', 'string', 'max:64'],
            'color' => ['nullable', 'string', 'max:16'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'client_created_at' => ['nullable', 'date'],
            'client_updated_at' => ['nullable', 'date'],
        ]);

        $userId = $request->user()->id;

        $category = Category::query()->updateOrCreate(
            ['user_id' => $userId, 'client_id' => $data['client_id']],
            [...$data, 'user_id' => $userId],
        );

        return response()->json(['data' => $category], 201);
    }
}
