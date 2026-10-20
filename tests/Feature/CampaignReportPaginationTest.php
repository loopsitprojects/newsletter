<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CampaignLog;
use App\Models\Subscriber;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CampaignReportPaginationTest extends TestCase
{
    use RefreshDatabase;

    private function createCampaign(): Campaign
    {
        return Campaign::create([
            'title' => 'Product Announcement Blast',
            'subject' => 'Huge Updates Coming Soon',
            'sender_name' => 'Newsletter Team',
            'sender_email' => 'news@example.com',
            'content_html' => '<p>Hello world!</p>',
            'target_type' => 'all',
            'status' => 'sent',
            'sent_count' => 30,
        ]);
    }

    public function test_user_can_view_campaign_report_with_paginated_logs(): void
    {
        $user = User::factory()->create();
        $campaign = $this->createCampaign();

        // Create 30 logs (default per_page is 25)
        for ($i = 1; $i <= 30; $i++) {
            $subscriber = Subscriber::create([
                'email' => "subscriber_{$i}@example.com",
                'status' => 'active',
            ]);

            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $subscriber->id,
                'status' => 'sent',
                'sent_at' => now(),
            ]);
        }

        $response = $this
            ->actingAs($user)
            ->get(route('campaigns.show', $campaign->id));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Campaigns/Show')
            ->has('campaign')
            ->has('logs.data', 25)
            ->where('logs.total', 30)
            ->where('logs.current_page', 1)
            ->where('logs.per_page', 25)
        );
    }

    public function test_user_can_paginate_to_page_two(): void
    {
        $user = User::factory()->create();
        $campaign = $this->createCampaign();

        for ($i = 1; $i <= 30; $i++) {
            $subscriber = Subscriber::create([
                'email' => "subscriber_{$i}@example.com",
                'status' => 'active',
            ]);

            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $subscriber->id,
                'status' => 'sent',
                'sent_at' => now(),
            ]);
        }

        $response = $this
            ->actingAs($user)
            ->get(route('campaigns.show', ['campaign' => $campaign->id, 'page' => 2]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Campaigns/Show')
            ->has('logs.data', 5)
            ->where('logs.current_page', 2)
            ->where('logs.total', 30)
        );
    }

    public function test_user_can_change_per_page_count(): void
    {
        $user = User::factory()->create();
        $campaign = $this->createCampaign();

        for ($i = 1; $i <= 30; $i++) {
            $subscriber = Subscriber::create([
                'email' => "subscriber_{$i}@example.com",
                'status' => 'active',
            ]);

            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'subscriber_id' => $subscriber->id,
                'status' => 'sent',
                'sent_at' => now(),
            ]);
        }

        $response = $this
            ->actingAs($user)
            ->get(route('campaigns.show', ['campaign' => $campaign->id, 'per_page' => 50]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Campaigns/Show')
            ->has('logs.data', 30)
            ->where('logs.per_page', 50)
            ->where('logs.total', 30)
        );
    }

    public function test_user_can_filter_logs_by_status(): void
    {
        $user = User::factory()->create();
        $campaign = $this->createCampaign();

        $sub1 = Subscriber::create(['email' => 'sent@example.com', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $sub1->id,
            'status' => 'sent',
        ]);

        $sub2 = Subscriber::create(['email' => 'failed@example.com', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $sub2->id,
            'status' => 'failed',
            'user_agent' => 'SMTP timeout error',
        ]);

        $response = $this
            ->actingAs($user)
            ->get(route('campaigns.show', ['campaign' => $campaign->id, 'status' => 'failed']));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Campaigns/Show')
            ->has('logs.data', 1)
            ->where('logs.data.0.status', 'failed')
        );
    }

    public function test_user_can_search_logs_by_subscriber_email(): void
    {
        $user = User::factory()->create();
        $campaign = $this->createCampaign();

        $sub1 = Subscriber::create(['email' => 'alice@company.org', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $sub1->id,
            'status' => 'sent',
        ]);

        $sub2 = Subscriber::create(['email' => 'bob@company.org', 'status' => 'active']);
        CampaignLog::create([
            'campaign_id' => $campaign->id,
            'subscriber_id' => $sub2->id,
            'status' => 'sent',
        ]);

        $response = $this
            ->actingAs($user)
            ->get(route('campaigns.show', ['campaign' => $campaign->id, 'search' => 'alice']));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Campaigns/Show')
            ->has('logs.data', 1)
            ->where('logs.data.0.subscriber.email', 'alice@company.org')
        );
    }
}
