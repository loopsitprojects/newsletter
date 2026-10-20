<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Automated hourly campaign batch dispatcher (50 emails per hour)
Schedule::command('campaigns:send-hourly-batch')
    ->everyMinute()
    ->withoutOverlapping();

// Automatically process ready database queue jobs if worker is not running as a daemon
Schedule::command('queue:work --stop-when-empty --max-time=50')
    ->everyMinute()
    ->withoutOverlapping();
