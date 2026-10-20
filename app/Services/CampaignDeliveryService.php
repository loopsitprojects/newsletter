<?php

namespace App\Services;

use App\Jobs\SendCampaignBatchJob;
use App\Models\ActivityLog;
use App\Models\Campaign;
use App\Models\CampaignLog;
use App\Models\Subscriber;
use Illuminate\Support\Str;

class CampaignDeliveryService
{
    public const DEFAULT_BATCH_SIZE = 50;

    public const HOURLY_COOLDOWN_MINUTES = 58;

    /**
     * Dispatch a campaign: sends the first 50 emails immediately,
     * and queues subsequent batches spaced 1 hour apart (50 emails/hour).
     */
    public function dispatchCampaign(Campaign $campaign, ?int $userId = null): void
    {
        $query = Subscriber::where('status', 'active');

        if ($campaign->target_type === 'group' && $campaign->subscriber_group_id) {
            $query->whereHas('groups', function ($q) use ($campaign) {
                $q->where('subscriber_groups.id', $campaign->subscriber_group_id);
            });
        }

        $subscribers = $query->get();

        if ($subscribers->isEmpty()) {
            $campaign->update([
                'status' => 'sent',
                'sent_at' => now(),
                'total_subscribers' => 0,
                'sent_count' => 0,
            ]);

            return;
        }

        $campaign->update([
            'status' => 'sending',
            'total_subscribers' => $subscribers->count(),
        ]);

        $createdLogIds = [];

        foreach ($subscribers as $subscriber) {
            $log = CampaignLog::firstOrCreate(
                [
                    'campaign_id' => $campaign->id,
                    'subscriber_id' => $subscriber->id,
                ],
                [
                    'tracking_token' => Str::random(40),
                    'status' => 'queued',
                ]
            );

            if (! $log->tracking_token) {
                $log->update(['tracking_token' => Str::random(40)]);
            }

            if ($log->status === 'queued') {
                $createdLogIds[] = $log->id;
            }
        }

        $batchSize = self::DEFAULT_BATCH_SIZE;
        $chunks = array_chunk($createdLogIds, $batchSize);

        // Process the first batch synchronously (immediate delivery of first 50)
        SendCampaignBatchJob::dispatchSync($campaign->id, $chunks[0]);

        // If queue driver supports delayed jobs (e.g. database, redis), queue subsequent hourly batches:
        if (config('queue.default') !== 'sync') {
            for ($i = 1; $i < count($chunks); $i++) {
                SendCampaignBatchJob::dispatch($campaign->id, $chunks[$i])
                    ->delay(now()->addHours($i));
            }
        }

        ActivityLog::create([
            'user_id' => $userId ?? auth()->id(),
            'action' => 'campaign.queued',
            'description' => "Dispatched campaign '{$campaign->title}' for {$subscribers->count()} active subscribers (first {$batchSize} sent now, subsequent batches scheduled 50/hour).",
            'properties' => [
                'campaign_id' => $campaign->id,
                'recipients' => $subscribers->count(),
                'batch_count' => count($chunks),
                'batch_size' => $batchSize,
            ],
            'ip_address' => request()->ip(),
        ]);
    }

    /**
     * Immediately process the next batch of queued emails for a campaign.
     */
    public function processNextBatch(Campaign $campaign, int $batchSize = self::DEFAULT_BATCH_SIZE): int
    {
        if ($campaign->status === 'cancelled') {
            return 0;
        }

        $queuedLogs = CampaignLog::where('campaign_id', $campaign->id)
            ->where('status', 'queued')
            ->orderBy('id', 'asc')
            ->limit($batchSize)
            ->pluck('id')
            ->toArray();

        if (empty($queuedLogs)) {
            $campaign->update([
                'status' => 'sent',
                'sent_at' => now(),
            ]);

            return 0;
        }

        SendCampaignBatchJob::dispatchSync($campaign->id, $queuedLogs);

        return count($queuedLogs);
    }

    /**
     * Check and launch any scheduled campaigns whose start time has arrived.
     */
    public function checkScheduledCampaigns(): int
    {
        $scheduledCampaigns = Campaign::where('status', 'scheduled')
            ->where('scheduled_at', '<=', now())
            ->get();

        $started = 0;
        foreach ($scheduledCampaigns as $campaign) {
            $this->dispatchCampaign($campaign);
            $started++;
        }

        return $started;
    }

    /**
     * Process hourly batches for all campaigns currently in 'sending' state.
     * Ensures only 1 batch (up to 50 emails) is processed per hour per campaign.
     *
     * @return array<int, array<string, mixed>>
     */
    public function processHourlyBatches(int $batchSize = self::DEFAULT_BATCH_SIZE, bool $force = false): array
    {
        $this->checkScheduledCampaigns();

        $sendingCampaigns = Campaign::where('status', 'sending')->get();
        $results = [];

        foreach ($sendingCampaigns as $campaign) {
            $remainingQueued = CampaignLog::where('campaign_id', $campaign->id)
                ->where('status', 'queued')
                ->count();

            if ($remainingQueued === 0) {
                $campaign->update([
                    'status' => 'sent',
                    'sent_at' => now(),
                ]);

                $results[] = [
                    'campaign_id' => $campaign->id,
                    'title' => $campaign->title,
                    'status' => 'completed',
                    'sent' => 0,
                    'remaining' => 0,
                ];

                continue;
            }

            $latestLog = CampaignLog::where('campaign_id', $campaign->id)
                ->whereNotNull('sent_at')
                ->orderByDesc('sent_at')
                ->first();

            $latestSentAt = $latestLog?->sent_at;

            if (! $force && $latestSentAt) {
                $nextAllowedAt = $latestSentAt->copy()->addMinutes(self::HOURLY_COOLDOWN_MINUTES);
                if (now()->lessThan($nextAllowedAt)) {
                    $nextScheduledAt = $latestSentAt->copy()->addHour();
                    $minutesUntilNext = max(1, (int) ceil(now()->diffInSeconds($nextScheduledAt, false) / 60));
                    $results[] = [
                        'campaign_id' => $campaign->id,
                        'title' => $campaign->title,
                        'status' => 'waiting',
                        'sent' => 0,
                        'remaining' => $remainingQueued,
                        'minutes_until_next' => $minutesUntilNext,
                    ];

                    continue;
                }
            }

            $sentCount = $this->processNextBatch($campaign, $batchSize);

            $results[] = [
                'campaign_id' => $campaign->id,
                'title' => $campaign->title,
                'status' => 'processed',
                'sent' => $sentCount,
                'remaining' => max(0, $remainingQueued - $sentCount),
            ];
        }

        return $results;
    }
}
