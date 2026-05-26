<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(Category::query()
            ->with('user:id,name,email')
            ->when($request->query('type'), fn ($query, string $type) => $query->where('type', $type))
            ->orderBy('name')
            ->paginate((int) $request->query('per_page', 25)));
    }
}
