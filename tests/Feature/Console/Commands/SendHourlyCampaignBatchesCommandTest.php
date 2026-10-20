<?php

namespace Tests\Feature\Console\Commands;

use App\Models\Campaign;
use App\Models\CampaignLog;
use App\Models\Subscriber;
use App\Services\CampaignDeliveryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class SendHourlyCampaignBatchesCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    private function createCampaign(string $status = 'sending'): Campaign
    {
        return Campaign::create([
            'title' => 'Weekly Digest Blast',
            'subject' => 'The Latest News This Week',
            'sender_name' => 'Editorial Team',
            'sender_email' => 'editor@example.com',
            'content_html' => '<p>Hello world newsletter content</p>',
            'target_type' => 'all',
            'status' => $status,
        ]);
    }

    public function test_command_runs_successfully_when_no_active_campaigns(): void
    {
        $this->artisan('campaigns:send-hourly-batch')
            ->expectsOutputToContain('No active campaigns currently waiting')
            ->assertExitCode(0);
    }

    public function test_command_processes_batch_of_50_queued_emails(): void
    {
        $campaign = $this->createCampaign('sending');

        for ($i = 1; $i <= 75; $i++) {
            $subscriber = Subscriber::create([
                'email' => "user_{$i}@example.com",
                'status' => 'active',
            ]);

            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $subscriber->id,
                'status' => 'queued',
            ]);
        }

        $this->artisan('campaigns:send-hourly-batch', ['--force' => true])
            ->expectsOutputToContain("Sent batch of 50 emails for 'Weekly Digest Blast'")
            ->assertExitCode(0);

        $this->assertEquals(50, CampaignLog::where('campaign_id', $campaign->id)->where('status', 'sent')->count());
        $this->assertEquals(25, CampaignLog::where('campaign_id', $campaign->id)->where('status', 'queued')->count());
        $this->assertEquals(50, $campaign->fresh()->sent_count);
    }

    public function test_command_respects_hourly_cooldown_and_waits(): void
    {
        $campaign = $this->createCampaign('sending');

        // Simulate a batch sent 15 minutes ago
        $subRecent = Subscriber::create(['email' => 'sent1@example.com', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $subRecent->id,
            'status' => 'sent',
            'sent_at' => now()->subMinutes(15),
        ]);

        // Remaining 50 queued
        for ($i = 1; $i <= 50; $i++) {
            $sub = Subscriber::create(['email' => "queue_{$i}@example.com", 'status' => 'active']);
            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $sub->id,
                'status' => 'queued',
            ]);
        }

        $this->artisan('campaigns:send-hourly-batch')
            ->expectsOutputToContain('Cooldown active')
            ->assertExitCode(0);

        // Queued emails should not have been sent yet
        $this->assertEquals(50, CampaignLog::where('campaign_id', $campaign->id)->where('status', 'queued')->count());
    }

    public function test_command_sends_batch_when_cooldown_has_elapsed(): void
    {
        $campaign = $this->createCampaign('sending');

        // Simulate previous batch sent 65 minutes ago (cooldown expired)
        $subPast = Subscriber::create(['email' => 'past@example.com', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $subPast->id,
            'status' => 'sent',
            'sent_at' => now()->subMinutes(65),
        ]);

        // 30 queued emails
        for ($i = 1; $i <= 30; $i++) {
            $sub = Subscriber::create(['email' => "due_{$i}@example.com", 'status' => 'active']);
            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $sub->id,
                'status' => 'queued',
            ]);
        }

        $this->artisan('campaigns:send-hourly-batch')
            ->expectsOutputToContain("Sent batch of 30 emails for 'Weekly Digest Blast'")
            ->assertExitCode(0);

        $this->assertEquals(0, CampaignLog::where('campaign_id', $campaign->id)->where('status', 'queued')->count());
        $this->assertEquals('sent', $campaign->fresh()->status);
    }

    public function test_dispatch_campaign_service_delivers_first_50_immediately(): void
    {
        $campaign = $this->createCampaign('draft');

        for ($i = 1; $i <= 110; $i++) {
            Subscriber::create([
                'email' => "subscriber_{$i}@example.com",
                'status' => 'active',
            ]);
        }

        app(CampaignDeliveryService::class)->dispatchCampaign($campaign);

        $fresh = $campaign->fresh();
        $this->assertEquals('sending', $fresh->status);
        $this->assertEquals(50, $fresh->sent_count);
        $this->assertEquals(60, CampaignLog::where('campaign_id', $campaign->id)->where('status', 'queued')->count());
    }
}
