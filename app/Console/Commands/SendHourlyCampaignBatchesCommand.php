<?php

namespace App\Console\Commands;

use App\Services\CampaignDeliveryService;
use Illuminate\Console\Command;

class SendHourlyCampaignBatchesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'campaigns:send-hourly-batch 
                            {--force : Force processing immediately without waiting for the 1-hour cooldown}
                            {--batch-size=50 : Maximum number of emails to send in this batch}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Automatically send batches of 50 campaign emails per hour';

    /**
     * Execute the console command.
     */
    public function handle(CampaignDeliveryService $deliveryService): int
    {
        $batchSize = (int) ($this->option('batch-size') ?: CampaignDeliveryService::DEFAULT_BATCH_SIZE);
        $force = (bool) $this->option('force');

        $this->info("Checking active campaigns for hourly email dispatch (limit: {$batchSize} emails/hour)...");

        $results = $deliveryService->processHourlyBatches($batchSize, $force);

        if (empty($results)) {
            $this->comment('No active campaigns currently waiting for email delivery.');

            return self::SUCCESS;
        }

        foreach ($results as $item) {
            $title = $item['title'];
            $status = $item['status'];

            if ($status === 'processed') {
                $this->info("✓ Sent batch of {$item['sent']} emails for '{$title}'. ({$item['remaining']} queued emails remaining)");
            } elseif ($status === 'waiting') {
                $this->line("⏳ Campaign '{$title}': Cooldown active. Next automated batch of {$batchSize} in ~{$item['minutes_until_next']} min. ({$item['remaining']} queued)");
            } elseif ($status === 'completed') {
                $this->info("★ Campaign '{$title}' has completed all email deliveries!");
            }
        }

        return self::SUCCESS;
    }
}
