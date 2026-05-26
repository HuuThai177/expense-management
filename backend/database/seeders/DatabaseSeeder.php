<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Device;
use App\Models\SyncBatch;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@expense-ai.local'],
            [
                'name' => 'System Admin',
                'password' => Hash::make('password123'),
                'email_verified_at' => now(),
                'is_admin' => true,
            ],
        );

        $demoUser = User::query()->updateOrCreate(
            ['email' => 'demo@expense-ai.local'],
            [
                'name' => 'Demo User',
                'password' => Hash::make('password123'),
                'email_verified_at' => now(),
                'is_admin' => false,
            ],
        );

        $secondUser = User::query()->updateOrCreate(
            ['email' => 'driver@expense-ai.local'],
            [
                'name' => 'Driver User',
                'password' => Hash::make('password123'),
                'email_verified_at' => now(),
                'is_admin' => false,
            ],
        );

        $this->seedDevice($demoUser, 'e7bf0ad8-2135-45df-a428-60399e6ff98e', 'Demo iPhone', 'ios');
        $this->seedDevice($secondUser, '8642c7e6-b339-4b18-9bdc-d19621f94302', 'Driver Android', 'android');

        $demoCategories = $this->seedCategories($demoUser, [
            ['client_id' => '6c82355c-83b0-4519-a28e-87f2357c7a01', 'type' => 'expense', 'name' => 'Ăn uống & Cà phê', 'icon' => '☕', 'color' => '#f59e0b', 'sort_order' => 10],
            ['client_id' => 'e2fa8a9c-73bf-4939-9501-d8e405fa0012', 'type' => 'expense', 'name' => 'Di chuyển', 'icon' => '↗', 'color' => '#3b82f6', 'sort_order' => 20],
            ['client_id' => '1a1b3b88-fb79-4986-95d5-1e88f38751ad', 'type' => 'income', 'name' => 'Thu nhập khác', 'icon' => '+', 'color' => '#10b981', 'sort_order' => 30],
        ]);

        $driverCategories = $this->seedCategories($secondUser, [
            ['client_id' => 'e3f8f08e-9978-4791-ac37-169dc5282014', 'type' => 'expense', 'name' => 'Xăng xe', 'icon' => '⛽', 'color' => '#ef4444', 'sort_order' => 10],
            ['client_id' => 'a763309f-ad2a-4285-b917-2eb83d6c28b2', 'type' => 'income', 'name' => 'Cuốc xe', 'icon' => '+', 'color' => '#22c55e', 'sort_order' => 20],
        ]);

        $this->seedTransactions($demoUser, $demoCategories, [
            ['client_id' => '9776f940-3882-4537-aed9-dd9095c2ab2c', 'category' => 'Ăn uống & Cà phê', 'type' => 'expense', 'amount' => 50000, 'note' => 'Cà phê sáng', 'source' => 'quick_action', 'occurred_at' => now()->subHours(3)],
            ['client_id' => '03ba484b-aee1-44db-8a05-4834e327565e', 'category' => 'Di chuyển', 'type' => 'expense', 'amount' => 80000, 'note' => 'Taxi', 'source' => 'manual', 'occurred_at' => now()->subDay()],
            ['client_id' => 'e0649887-4064-495a-b99d-506b7ad7c5bc', 'category' => 'Thu nhập khác', 'type' => 'income', 'amount' => 500000, 'note' => 'Hoàn tiền', 'source' => 'camera', 'detected_confidence' => 98.70, 'occurred_at' => now()->subDays(2)],
        ]);

        $this->seedTransactions($secondUser, $driverCategories, [
            ['client_id' => '2c62c8bb-5427-4d93-9675-0645f21ee810', 'category' => 'Cuốc xe', 'type' => 'income', 'amount' => 200000, 'note' => 'Cuốc xe hoàn thành', 'source' => 'quick_action', 'occurred_at' => now()->subHours(5)],
            ['client_id' => '7f98f34d-483f-408d-8290-0cd2ccb5e973', 'category' => 'Xăng xe', 'type' => 'expense', 'amount' => 50000, 'note' => 'Đổ xăng', 'source' => 'quick_action', 'occurred_at' => now()->subHours(2)],
        ]);

        SyncBatch::query()->updateOrCreate(
            ['batch_uuid' => '806f96b2-4b1c-4483-8a93-184a922372d4'],
            [
                'user_id' => $demoUser->id,
                'pushed_count' => 3,
                'pulled_count' => 0,
                'errors' => null,
            ],
        );
    }

    private function seedDevice(User $user, string $deviceUuid, string $name, string $platform): void
    {
        Device::query()->updateOrCreate(
            ['device_uuid' => $deviceUuid],
            [
                'user_id' => $user->id,
                'name' => $name,
                'platform' => $platform,
                'last_seen_at' => now()->subMinutes(15),
            ],
        );
    }

    /**
     * @param array<int, array<string, mixed>> $rows
     * @return array<string, Category>
     */
    private function seedCategories(User $user, array $rows): array
    {
        $categories = [];

        foreach ($rows as $row) {
            $category = Category::query()->updateOrCreate(
                ['user_id' => $user->id, 'client_id' => $row['client_id']],
                [
                    ...$row,
                    'user_id' => $user->id,
                    'client_created_at' => now()->subDays(7),
                    'client_updated_at' => now()->subDays(7),
                ],
            );

            $categories[$category->name] = $category;
        }

        return $categories;
    }

    /**
     * @param array<string, Category> $categories
     * @param array<int, array<string, mixed>> $rows
     */
    private function seedTransactions(User $user, array $categories, array $rows): void
    {
        foreach ($rows as $row) {
            $category = $categories[$row['category']] ?? null;
            $occurredAt = $row['occurred_at'];

            Transaction::query()->updateOrCreate(
                ['user_id' => $user->id, 'client_id' => $row['client_id']],
                [
                    'user_id' => $user->id,
                    'category_id' => $category?->id,
                    'client_id' => $row['client_id'],
                    'type' => $row['type'],
                    'amount' => $row['amount'],
                    'currency' => 'VND',
                    'note' => $row['note'] ?? null,
                    'source' => $row['source'] ?? 'manual',
                    'detected_confidence' => $row['detected_confidence'] ?? null,
                    'occurred_at' => $occurredAt,
                    'client_created_at' => $occurredAt,
                    'client_updated_at' => $occurredAt,
                ],
            );
        }
    }
}
