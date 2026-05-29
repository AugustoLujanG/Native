import { Inject, Injectable, Logger, forwardRef } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { Meeting } from "../../meetings/entities/meeting.entity";
import { MeetingsService } from "../../meetings/meetings.service";

@Injectable()
export class MeetingReminderScheduler {
    private readonly logger = new Logger(MeetingReminderScheduler.name);

    constructor(
        @Inject(forwardRef(() => MeetingsService))
        private readonly meetingsService: MeetingsService
    ) {}

    /** Runs every 10 minutes; sends reminder to subscribers of meetings that start in ~1 hour */
    @Cron("*/10 * * * *")
    async handleMeetingRemindersOneHourBefore(): Promise<void> {
        try {
            this.logger.log("Starting meeting reminder job (1 hour before)");

            const meetingsStartingInOneHour =
                await this.meetingsService.getMeetingsStartingInOneHour();

            if (meetingsStartingInOneHour.length === 0) {
                this.logger.log("No meetings starting in 1 hour");
                return;
            }

            this.logger.log(
                `Found ${meetingsStartingInOneHour.length} meetings starting in ~1 hour`
            );

            for (const meeting of meetingsStartingInOneHour) {
                await this.sendRemindersToMeetingSubscribers(meeting);
            }

            this.logger.log("Meeting reminder job (1 hour before) completed");
        } catch (error) {
            this.logger.error(`Error in meeting reminder job: ${(error as Error)?.message}`);
        }
    }

    private async sendRemindersToMeetingSubscribers(meeting: Meeting): Promise<void> {
        try {
            const subscribersWithNotificationsEnabled =
                await this.meetingsService.getSubscriptionsForMeeting(meeting.id);

            if (subscribersWithNotificationsEnabled.length === 0) {
                this.logger.log(`No subscribers found for meeting ${meeting.id}`);
                return;
            }

            this.logger.log(
                `Sending reminder to ${subscribersWithNotificationsEnabled.length} subscribers for meeting ${meeting.id}`
            );

            for (const subscriber of subscribersWithNotificationsEnabled) {
                await this.meetingsService.sendReminderNotification(meeting, subscriber);
            }
        } catch (error) {
            this.logger.error(
                `Error sending reminders for meeting ${meeting.id}: ${(error as Error)?.message}`
            );
        }
    }
}
