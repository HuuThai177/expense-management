<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'device_id',
    'batch_uuid',
    'pushed_count',
    'pulled_count',
    'errors',
])]
class SyncBatch extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'errors' => 'array',
            'pushed_count' => 'integer',
            'pulled_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(Device::class);
    }
}
