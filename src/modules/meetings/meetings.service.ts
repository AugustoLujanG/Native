import { Inject, Injectable, Logger, forwardRef } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
    DatabaseError,
    DomainError,
    NotFoundError,
    ValidationError,
} from "src/errors/domain.error";
import { escapeLike, parseQuery } from "src/helpers/query-filter";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import { Between, FindOptionsWhere, ILike, QueryFailedError, Repository } from "typeorm";
import { NewsletterBroadcastService } from "../newsletter/newsletter-broadcast.service";
import { NotificationType } from "../notifications/enums/notification-type.enum";
import { NotificationsService } from "../notifications/notifications.service";
import { Profile } from "../profile/entities/profile.entity";
import { EntityType } from "../translations/enums/entity-type.enum";
import { TranslationKey } from "../translations/enums/translation-key.enum";
import { TranslationFactory } from "../translations/factories/translation.factory";
import { TranslationsService } from "../translations/translations.service";
import {
    CreateMeetingDTO,
    MeetingPreviousValuesDTO,
    SubscribeToMeetingDTO,
    UpdateMeetingDTO,
} from "./dto/meeting.dto";
import { MeetingNotification } from "./entities/meeting-notification.entity";
import { MeetingSubscription } from "./entities/meeting-subscription.entity";
import { Meeting } from "./entities/meeting.entity";
import { MeetingStatus } from "./enums/meeting-status.enum";
import { MeetingDetails, MeetingMapper } from "./mappers/meeting.mapper";

@Injectable()
export class MeetingsService {
    private readonly logger = new Logger(MeetingsService.name);

    constructor(
        @InjectRepository(Meeting)
        private readonly meetingRepository: Repository<Meeting>,
        @InjectRepository(MeetingSubscription)
        private readonly meetingSubscriptionRepository: Repository<MeetingSubscription>,
        @InjectRepository(MeetingNotification)
        private readonly meetingNotificationRepository: Repository<MeetingNotification>,
        @InjectRepository(Profile)
        private readonly profileRepository: Repository<Profile>,
        private readonly translationsService: TranslationsService,
        private readonly translationFactory: TranslationFactory,
        @Inject(forwardRef(() => NotificationsService))
        private readonly notificationsService: NotificationsService,
        private readonly newsletterBroadcastService: NewsletterBroadcastService
    ) {}

    async create(createMeetingDTO: CreateMeetingDTO): Promise<MeetingDetails> {
        try {
            const meeting = await this.createMeeting(createMeetingDTO);

            await this.createMeetingTranslations(meeting.id, createMeetingDTO.translations);

            const details = await this.getMeetingWithTranslations(meeting.id);

            void this.newsletterBroadcastService
                .notifyMeetingPublished(details)
                .catch(err =>
                    this.logger.warn(
                        `Newsletter broadcast (meeting ${meeting.id}): ${(err as Error)?.message}`
                    )
                );

            return details;
        } catch (error) {
            return this.handleError(error, "Error creating meeting");
        }
    }

    async getMeeting(id: string): Promise<MeetingDetails> {
        try {
            return await this.getMeetingWithTranslations(id);
        } catch (error) {
            return this.handleError(error, "Error getting meeting");
        }
    }

    async getCalendarIcs(meetingId: string): Promise<string> {
        try {
            const meetingDetails = await this.getMeetingWithTranslations(meetingId);

            return this.buildIcsContent(meetingDetails);
        } catch (error) {
            return this.handleError(error, "Error generating calendar file");
        }
    }

    private buildIcsContent(details: MeetingDetails): string {
        const title =
            details.translations?.es?.title ??
            details.translations?.en?.title ??
            Object.values(details.translations ?? {})[0]?.title ??
            "Meeting";

        const description =
            details.translations?.es?.description ??
            details.translations?.en?.description ??
            Object.values(details.translations ?? {})[0]?.description ??
            "";

        const startDate = new Date(details.date);

        const endDate = new Date(startDate.getTime() + details.duration * 60 * 1000);

        const formatIcsUtc = (d: Date) => {
            const y = d.getUTCFullYear();
            const m = String(d.getUTCMonth() + 1).padStart(2, "0");
            const day = String(d.getUTCDate()).padStart(2, "0");
            const h = String(d.getUTCHours()).padStart(2, "0");
            const min = String(d.getUTCMinutes()).padStart(2, "0");
            const s = String(d.getUTCSeconds()).padStart(2, "0");
            return `${y}${m}${day}T${h}${min}${s}Z`;
        };

        const escapeIcs = (text: string) =>
            String(text)
                .replace(/\\/g, "\\\\")
                .replace(/;/g, "\\;")
                .replace(/,/g, "\\,")
                .replace(/\n/g, "\\n");

        const uid = `${details.id}@profile-service`;
        const dtstamp = formatIcsUtc(new Date());
        const dtstart = formatIcsUtc(startDate);
        const dtend = formatIcsUtc(endDate);

        const isUrl = (s: string) => /^https?:\/\/\S+/i.test(String(s).trim());

        const isGoogleMeet = (s: string) =>
            /^https:\/\/meet\.google\.com\/\S+/i.test(String(s).trim());

        const locationIsUrl = details.location && isUrl(details.location);

        const locationIsGoogleMeet = details.location && isGoogleMeet(details.location);

        const locationLine =
            details.location && !locationIsGoogleMeet
                ? `LOCATION:${escapeIcs(details.location)}`
                : locationIsGoogleMeet
                  ? "LOCATION:Videollamada Google Meet"
                  : null;

        const meetLinkText = locationIsGoogleMeet
            ? `Unirse a la videollamada: ${details.location!.trim()}`
            : "";
        const descriptionForIcs = locationIsGoogleMeet
            ? description
                ? `DESCRIPTION:${escapeIcs(description)}\\n\\n${escapeIcs(meetLinkText)}`
                : `DESCRIPTION:${escapeIcs(meetLinkText)}`
            : description
              ? `DESCRIPTION:${escapeIcs(description)}`
              : null;

        const urlLine =
            locationIsUrl && !locationIsGoogleMeet ? `URL:${details.location!.trim()}` : null;

        const lines = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Native Antarcticans//Profile Service//EN",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            `UID:${uid}`,
            `DTSTAMP:${dtstamp}`,
            `DTSTART:${dtstart}`,
            `DTEND:${dtend}`,
            `SUMMARY:${escapeIcs(title)}`,
            descriptionForIcs,
            locationLine,
            urlLine,
            "END:VEVENT",
            "END:VCALENDAR",
        ].filter(Boolean);

        return lines.join("\r\n");
    }

    async queryMeetings(
        filter: Record<string, any>,
        pagination: PaginationQueryDTO
    ): Promise<[MeetingDetails[], number]> {
        try {
            const { q, ...rest } = filter as Record<string, any>;
            const queryParams = parseQuery(this.meetingRepository, rest, pagination);

            const andFilters = queryParams.parsedFilters ?? {};
            const needle = q?.toString().trim();

            const baseWhere = needle
                ? [
                      { ...andFilters, location: ILike(`%${escapeLike(needle)}%`) },
                      { ...andFilters, status: ILike(`%${escapeLike(needle)}%`) },
                  ]
                : andFilters;

            const isArrayWhere = Array.isArray(baseWhere);

            const rowsPromise = this.meetingRepository.find({
                where: isArrayWhere ? baseWhere : baseWhere,
                skip: queryParams.skip,
                take: queryParams.take,
                order: queryParams.order || { date: "ASC" },
            });

            const totalPromise = this.meetingRepository.count({
                where: isArrayWhere ? baseWhere : baseWhere,
            });

            const [rows, total] = await Promise.all([rowsPromise, totalPromise]);

            const details = await Promise.all(
                rows.map(meeting => this.getMeetingWithTranslations(meeting.id))
            );

            return [details, total];
        } catch (error) {
            return this.handleError(error, "Error querying meetings");
        }
    }

    async getAllMeetings(
        page: number,
        limit: number
    ): Promise<{ meetings: MeetingDetails[]; total: number }> {
        try {
            this.validatePagination(page, limit);

            const skip = (page - 1) * limit;
            const [meetings, total] = await this.meetingRepository.findAndCount({
                skip,
                take: limit,
                order: {
                    date: "ASC",
                },
            });

            const meetingsWithTranslations = await Promise.all(
                meetings.map(meeting => this.getMeetingWithTranslations(meeting.id))
            );

            return { meetings: meetingsWithTranslations, total };
        } catch (error) {
            return this.handleError(error, "Error getting all meetings");
        }
    }

    async updateMeeting(id: string, updateMeetingDTO: UpdateMeetingDTO): Promise<MeetingDetails> {
        try {
            const meeting = await this.getMeetingById(id);

            const previousStatus = meeting.status;

            const previousValues: MeetingPreviousValuesDTO = {
                date: meeting.date,
                timezone: meeting.timezone,
                location: meeting.location,
                duration: meeting.duration,
                max_attendees: meeting.max_attendees,
                status: meeting.status,
                type: meeting.type,
            };

            if (updateMeetingDTO.type) {
                meeting.type = updateMeetingDTO.type;
            }

            if (updateMeetingDTO.date) {
                meeting.date = updateMeetingDTO.date;
            }

            if (updateMeetingDTO.timezone) {
                meeting.timezone = updateMeetingDTO.timezone;
            }

            if (updateMeetingDTO.location) {
                meeting.location = updateMeetingDTO.location;
            }

            if (updateMeetingDTO.duration) {
                meeting.duration = updateMeetingDTO.duration;
            }

            if (updateMeetingDTO.maxAttendees) {
                meeting.max_attendees = updateMeetingDTO.maxAttendees;
            }

            if (updateMeetingDTO.status) {
                meeting.status = updateMeetingDTO.status;
            }

            await this.meetingRepository.save(meeting);

            if (updateMeetingDTO.translations) {
                await this.translationFactory.updateEntityTranslations(
                    meeting.id,
                    EntityType.MEETING,
                    updateMeetingDTO.translations
                );
            }

            const shouldNotify = this.shouldNotifyOnUpdate(
                previousStatus,
                meeting.status,
                updateMeetingDTO
            );

            if (shouldNotify) {
                await this.notifySubscribers(
                    meeting.id,
                    updateMeetingDTO.status === MeetingStatus.CANCELLED,
                    updateMeetingDTO,
                    meeting,
                    previousValues
                );
            }

            return await this.getMeetingWithTranslations(meeting.id);
        } catch (error) {
            return this.handleError(error, "Error updating meeting");
        }
    }

    async deleteMeeting(id: string): Promise<void> {
        try {
            const meeting = await this.getMeetingById(id);

            const subscriptions = await this.meetingSubscriptionRepository.find({
                where: { meeting_id: id },
                order: { created_at: "ASC" },
            });

            if (subscriptions.length > 0) {
                await this.sendMeetingDeletionCancellationEmails(meeting, subscriptions);
            }

            await this.translationsService.deleteTranslationsByEntity(
                EntityType.MEETING,
                meeting.id
            );

            await this.meetingNotificationRepository.delete({ meeting_id: id });

            await this.meetingSubscriptionRepository.delete({ meeting_id: id });

            await this.meetingRepository.remove(meeting);
        } catch (error) {
            return this.handleError(error, "Error deleting meeting");
        }
    }

    /**
     * Cancellation emails when the meeting row is about to be removed (no notification rows kept).
     */
    private async sendMeetingDeletionCancellationEmails(
        meeting: Meeting,
        subscribers: MeetingSubscription[]
    ): Promise<void> {
        if (subscribers.length === 0) {
            return;
        }

        const meetingTranslations = await this.translationsService.getTranslationsByEntity(
            EntityType.MEETING,
            meeting.id
        );

        const titleTranslation = meetingTranslations.find(
            translation => translation.key === TranslationKey.TITLE
        );

        const meetingTitle = titleTranslation?.value ?? "Meeting";

        const emailSubject = `Meeting cancelled: ${meetingTitle}`;

        const { body: emailBody, htmlBody: emailHtmlBody } = this.getUpdateNotificationContent(
            true,
            meetingTitle
        );

        await Promise.all(
            subscribers.map(async subscriber => {
                try {
                    await this.notificationsService.sendEmail({
                        to: subscriber.email,
                        subject: emailSubject,
                        body: emailBody,
                        htmlBody: emailHtmlBody,
                    });
                } catch (error) {
                    this.logger.warn(
                        `Failed to send deletion cancellation to ${subscriber.email}: ${(error as Error)?.message}`
                    );
                }
            })
        );
    }

    async subscribeToMeeting(
        meetingId: string,
        userId: string | null,
        email: string,
        subscribeDTO?: SubscribeToMeetingDTO
    ): Promise<void> {
        try {
            const profile = await this.profileRepository.findOne({
                where: { id: userId },
            });

            const subscriptionEmail = (subscribeDTO?.email || profile.mail || "").trim();

            if (!subscriptionEmail) {
                throw new ValidationError(
                    "Email is required. When not logged in, send it in the request body."
                );
            }

            const meeting = await this.getMeetingById(meetingId);

            this.validateSubscription(meeting, userId, subscriptionEmail);

            const existing = await this.meetingSubscriptionRepository.findOne({
                where: { meeting_id: meetingId, email: subscriptionEmail },
            });

            if (existing) {
                throw new ValidationError(
                    "This email is already subscribed to this meeting. Each email can only be subscribed once per meeting."
                );
            }

            const subscription = this.meetingSubscriptionRepository.create({
                meeting_id: meetingId,
                profile_id: profile?.id ?? null,
                email: subscriptionEmail,
                notifications_enabled: true,
            });

            await this.meetingSubscriptionRepository.save(subscription);

            await this.sendSubscriptionConfirmationEmail(meeting, subscriptionEmail);
        } catch (error) {
            return this.handleError(error, "Error subscribing to meeting");
        }
    }

    private async sendSubscriptionConfirmationEmail(
        meeting: Meeting,
        subscriberEmail: string
    ): Promise<void> {
        try {
            const content = await this.buildSubscriptionConfirmationEmailContent(meeting);

            await this.notificationsService.sendEmail({
                to: subscriberEmail,
                subject: content.subject,
                body: content.body,
            });
        } catch (error) {
            this.logger.warn(
                `Failed to send subscription confirmation to ${subscriberEmail}: ${(error as Error)?.message}`
            );
        }
    }

    private async buildSubscriptionConfirmationEmailContent(meeting: Meeting): Promise<{
        subject: string;
        body: string;
    }> {
        try {
            const meetingTranslations = await this.translationsService.getTranslationsByEntity(
                EntityType.MEETING,
                meeting.id
            );

            const titleTranslation = meetingTranslations.find(t => t.key === TranslationKey.TITLE);

            const meetingTitle = titleTranslation?.value ?? "Meeting";

            const descriptionTranslation = meetingTranslations.find(
                t => t.key === TranslationKey.DESCRIPTION
            );

            const meetingDescription = descriptionTranslation?.value ?? "";

            const dateTimeStr = this.formatDateWithTimezoneOffset(meeting.date, meeting.timezone);

            const bodyLines = [
                "You have successfully subscribed to the event.",
                "",
                "Details:",
                `• Title: ${meetingTitle}`,
                `• Date and time: ${dateTimeStr}`,
                `• Duration: ${meeting.duration} minutes`,
                `• Location: ${meeting.location}`,
            ];

            if (meetingDescription) {
                bodyLines.push("", "Description:", meetingDescription);
            }

            bodyLines.push(
                "",
                "If you wish, you can add the event to your calendar from the website."
            );

            return {
                subject: `Subscription confirmed: ${meetingTitle}`,
                body: bodyLines.join("\n"),
            };
        } catch (error) {
            return this.handleError(error, "Error building subscription confirmation email");
        }
    }

    async getSubscriptionsByUser(
        userId: string
    ): Promise<Array<{ subscription: MeetingSubscription; meeting: MeetingDetails }>> {
        try {
            const subs = await this.meetingSubscriptionRepository.find({
                where: { profile_id: userId },
            });

            const result: Array<{ subscription: MeetingSubscription; meeting: MeetingDetails }> =
                [];

            for (const sub of subs) {
                const meeting = await this.getMeetingWithTranslations(sub.meeting_id);

                result.push({ subscription: sub, meeting });
            }

            return result;
        } catch (error) {
            return this.handleError(error, "Error getting subscriptions by user");
        }
    }

    async unsubscribeFromMeeting(
        meetingId: string,
        userId: string | null,
        userEmail: string | null
    ): Promise<void> {
        try {
            const subscription = await this.findSubscription(meetingId, userId, userEmail);

            if (!subscription) {
                throw new NotFoundError("MeetingSubscription");
            }

            await this.meetingSubscriptionRepository.remove(subscription);
        } catch (error) {
            return this.handleError(error, "Error unsubscribing from meeting");
        }
    }

    async getMeetingsStartingInOneHour(): Promise<Meeting[]> {
        try {
            const now = new Date();

            const oneHourFromNowMin = new Date(now.getTime() + 55 * 60 * 1000);

            const oneHourFromNowMax = new Date(now.getTime() + 65 * 60 * 1000);

            return await this.meetingRepository.find({
                where: {
                    status: MeetingStatus.SCHEDULED,
                    date: Between(oneHourFromNowMin, oneHourFromNowMax),
                },
            });
        } catch (error) {
            return this.handleError(error, "Error getting meetings starting in one hour");
        }
    }

    async getSubscriptionsForMeeting(meetingId: string): Promise<MeetingSubscription[]> {
        try {
            return await this.meetingSubscriptionRepository.find({
                where: {
                    meeting_id: meetingId,
                    notifications_enabled: true,
                },
            });
        } catch (error) {
            return this.handleError(error, "Error getting subscriptions for meeting");
        }
    }

    async getMeetingSubscriptionsForAdmin(
        meetingId: string,
        emailFilter?: string
    ): Promise<{
        meeting: MeetingDetails;
        subscriptions: MeetingSubscription[];
    }> {
        try {
            await this.getMeetingById(meetingId);

            const where: FindOptionsWhere<MeetingSubscription> = {
                meeting_id: meetingId,
            };

            const trimmed = emailFilter?.trim();

            if (trimmed) {
                where.email = ILike(`%${escapeLike(trimmed)}%`);
            }

            const subscriptions = await this.meetingSubscriptionRepository.find({
                where,
                order: { created_at: "ASC" },
            });

            const meeting = await this.getMeetingWithTranslations(meetingId);

            return { meeting, subscriptions };
        } catch (error) {
            return this.handleError(error, "Error getting meeting subscriptions for admin");
        }
    }

    async sendReminderToAllSubscribers(meetingId: string): Promise<{ sent: number }> {
        try {
            const meeting = await this.getMeetingById(meetingId);

            const subscribers = await this.meetingSubscriptionRepository.find({
                where: { meeting_id: meetingId },
            });

            if (subscribers.length === 0) {
                return { sent: 0 };
            }

            const reminderContent = await this.buildReminderEmailContent(meeting);

            const sendResults = await Promise.all(
                subscribers.map(subscriber =>
                    this.sendReminderEmailToSubscriber(meeting.id, subscriber, reminderContent)
                )
            );
            const emailsSentCount = sendResults.filter(Boolean).length;

            return { sent: emailsSentCount };
        } catch (error) {
            return this.handleError(error, "Error sending reminder to all subscribers");
        }
    }

    private async buildReminderEmailContent(meeting: Meeting): Promise<{
        subject: string;
        body: string;
    }> {
        try {
            const meetingTranslations = await this.translationsService.getTranslationsByEntity(
                EntityType.MEETING,
                meeting.id
            );

            const titleTranslation = meetingTranslations.find(
                translation => translation.key === TranslationKey.TITLE
            );
            const meetingTitle = titleTranslation?.value ?? "Meeting";

            const descriptionTranslation = meetingTranslations.find(
                translation => translation.key === TranslationKey.DESCRIPTION
            );
            const meetingDescription = descriptionTranslation?.value ?? "";

            const formattedDate = meeting.date.toLocaleString("en-US", {
                timeZone: meeting.timezone,
            });

            const emailBody = [
                `Reminder: ${meetingTitle}`,
                meetingDescription ? `\n${meetingDescription}\n` : "",
                `Date and time: ${formattedDate} (timezone: ${meeting.timezone})`,
                `Duration: ${meeting.duration} minutes`,
                `Location: ${meeting.location}`,
            ]
                .filter(Boolean)
                .join("\n");

            return {
                subject: `Reminder: ${meetingTitle}`,
                body: emailBody,
            };
        } catch (error) {
            return this.handleError(error, "Error building reminder email content");
        }
    }

    private async sendReminderEmailToSubscriber(
        meetingId: string,
        subscriber: MeetingSubscription,
        content: { subject: string; body: string }
    ): Promise<boolean> {
        try {
            await this.notificationsService.sendEmail({
                to: subscriber.email,
                subject: content.subject,
                body: content.body,
            });

            await this.createNotificationRecord(
                meetingId,
                subscriber.profile_id,
                subscriber.email,
                NotificationType.REMINDER
            );

            return true;
        } catch (sendError) {
            this.logger.warn(
                `Failed to send reminder to ${subscriber.email}: ${(sendError as Error)?.message}`
            );
            return false;
        }
    }

    async sendReminderNotification(
        meeting: Meeting,
        subscriber: MeetingSubscription
    ): Promise<void> {
        try {
            const reminderContent = await this.buildReminderEmailContent(meeting);

            await this.notificationsService.sendEmail({
                to: subscriber.email,
                subject: reminderContent.subject,
                body: reminderContent.body,
            });

            await this.createNotificationRecord(
                meeting.id,
                subscriber.profile_id,
                subscriber.email,
                NotificationType.REMINDER
            );
        } catch (error) {
            return this.handleError(error, "Error sending reminder notification");
        }
    }

    async sendReminderToSubscription(meetingId: string, subscriptionId: string): Promise<void> {
        try {
            const subscription = await this.meetingSubscriptionRepository.findOne({
                where: { id: subscriptionId, meeting_id: meetingId },
            });

            if (!subscription) {
                throw new NotFoundError("MeetingSubscription");
            }

            const meeting = await this.getMeetingById(meetingId);
            await this.sendReminderNotification(meeting, subscription);
        } catch (error) {
            return this.handleError(error, "Error sending reminder to subscription");
        }
    }

    private async createMeeting(createMeetingDTO: CreateMeetingDTO): Promise<Meeting> {
        try {
            const meeting = this.meetingRepository.create({
                type: createMeetingDTO.type,
                date: createMeetingDTO.date,
                timezone: createMeetingDTO.timezone,
                location: createMeetingDTO.location,
                duration: createMeetingDTO.duration,
                max_attendees: createMeetingDTO.maxAttendees || null,
                status: MeetingStatus.SCHEDULED,
            });

            return await this.meetingRepository.save(meeting);
        } catch (error) {
            return this.handleError(error, "Error creating meeting record");
        }
    }

    private async createMeetingTranslations(
        meetingId: string,
        translations: {
            [languageCode: string]: {
                [key: string]: string;
            };
        }
    ): Promise<void> {
        try {
            const meeting = { id: meetingId } as Meeting;

            await this.translationFactory.createEntityWithTranslations(
                meeting,
                EntityType.MEETING,
                translations
            );
        } catch (error) {
            return this.handleError(error, "Error creating meeting translations");
        }
    }

    private async getMeetingWithTranslations(meetingId: string): Promise<MeetingDetails> {
        try {
            const meeting = await this.getMeetingById(meetingId);

            const translations = await this.translationsService.getTranslationsByEntity(
                EntityType.MEETING,
                meeting.id
            );

            return MeetingMapper.toMeetingDetails(meeting, translations);
        } catch (error) {
            return this.handleError(error, "Error getting meeting with translations");
        }
    }

    private async getMeetingById(id: string): Promise<Meeting> {
        try {
            const meeting = await this.meetingRepository.findOne({
                where: { id },
            });

            if (!meeting) {
                throw new NotFoundError("Meeting", id);
            }

            return meeting;
        } catch (error) {
            return this.handleError(error, "Error getting meeting by id");
        }
    }

    private async findSubscription(
        meetingId: string,
        userId: string | null,
        userEmail: string | null
    ): Promise<MeetingSubscription | null> {
        try {
            if (userId) {
                const byProfile = await this.meetingSubscriptionRepository.findOne({
                    where: { meeting_id: meetingId, profile_id: userId },
                });

                if (byProfile) return byProfile;
            }

            if (userEmail?.trim()) {
                return await this.meetingSubscriptionRepository.findOne({
                    where: { meeting_id: meetingId, email: userEmail.trim() },
                });
            }

            return null;
        } catch (error) {
            return this.handleError(error, "Error finding subscription");
        }
    }

    private validateSubscription(meeting: Meeting, _userId: string | null, _email: string): void {
        if (meeting.status === MeetingStatus.CANCELLED) {
            throw new ValidationError("Cannot subscribe to a cancelled meeting");
        }

        if (meeting.max_attendees) {
            const subscriptionCount = meeting.subscriptions?.length || 0;
            if (subscriptionCount >= meeting.max_attendees) {
                throw new ValidationError("Meeting has reached maximum attendees");
            }
        }
    }

    private shouldNotifyOnUpdate(
        previousStatus: MeetingStatus,
        newStatus: MeetingStatus,
        updateDTO: UpdateMeetingDTO
    ): boolean {
        if (newStatus === MeetingStatus.CANCELLED) {
            return true;
        }

        const hasAnyUpdate =
            updateDTO.type ||
            updateDTO.date ||
            updateDTO.timezone ||
            updateDTO.location ||
            updateDTO.duration ||
            updateDTO.maxAttendees ||
            updateDTO.status ||
            (updateDTO.translations && Object.keys(updateDTO.translations).length > 0);

        return !!hasAnyUpdate;
    }

    private async notifySubscribers(
        meetingId: string,
        isCancellation: boolean,
        updateDTO?: UpdateMeetingDTO,
        meetingAfter?: Meeting,
        previousValues?: MeetingPreviousValuesDTO
    ): Promise<void> {
        try {
            const subscribers = isCancellation
                ? await this.meetingSubscriptionRepository.find({
                      where: { meeting_id: meetingId },
                      order: { created_at: "ASC" },
                  })
                : await this.getSubscriptionsForMeeting(meetingId);

            const meeting = await this.getMeetingById(meetingId);

            const meetingTranslations = await this.translationsService.getTranslationsByEntity(
                EntityType.MEETING,
                meeting.id
            );

            const titleTranslation = meetingTranslations.find(
                translation => translation.key === TranslationKey.TITLE
            );

            const meetingTitle = titleTranslation?.value ?? "Meeting";

            const notificationType = isCancellation
                ? NotificationType.CANCELLATION
                : NotificationType.UPDATE;

            const emailSubject = isCancellation
                ? `Meeting cancelled: ${meetingTitle}`
                : `Meeting updated: ${meetingTitle}`;

            const { body: emailBody, htmlBody: emailHtmlBody } = this.getUpdateNotificationContent(
                isCancellation,
                meetingTitle,
                updateDTO,
                meetingAfter,
                previousValues
            );

            await Promise.all(
                subscribers.map(subscriber =>
                    this.sendUpdateNotificationToSubscriber(
                        meetingId,
                        subscriber,
                        notificationType,
                        emailSubject,
                        emailBody,
                        emailHtmlBody
                    )
                )
            );
        } catch (error) {
            return this.handleError(error, "Error notifying subscribers");
        }
    }

    private getUpdateNotificationContent(
        isCancellation: boolean,
        meetingTitle: string,
        updateDTO?: UpdateMeetingDTO,
        meetingAfter?: Meeting,
        previousValues?: MeetingPreviousValuesDTO
    ): { body: string; htmlBody?: string } {
        if (isCancellation) {
            return { body: `The meeting "${meetingTitle}" has been cancelled.` };
        }

        const hasChangeDetails =
            updateDTO && meetingAfter && previousValues && this.hasAnyMeetingFieldChange(updateDTO);

        if (hasChangeDetails) {
            const { plain, html } = this.buildUpdateChangesMessage(
                updateDTO,
                meetingAfter,
                previousValues,
                meetingTitle
            );
            return { body: plain, htmlBody: html };
        }

        return {
            body: `The meeting "${meetingTitle}" has been updated. Please review the new details.`,
        };
    }

    private hasAnyMeetingFieldChange(updateDTO: UpdateMeetingDTO): boolean {
        return !!(
            updateDTO.type ??
            updateDTO.date ??
            updateDTO.timezone ??
            updateDTO.location ??
            updateDTO.duration ??
            updateDTO.maxAttendees ??
            updateDTO.status ??
            (updateDTO.translations && Object.keys(updateDTO.translations).length > 0)
        );
    }

    private formatDateWithTimezoneOffset(date: Date, timezone: string): string {
        const dateStr = date.toLocaleString("en-US", {
            dateStyle: "short",
            timeStyle: "short",
            timeZone: timezone,
        });

        try {
            const parts = new Intl.DateTimeFormat("en-US", {
                timeZone: timezone,
                timeZoneName: "longOffset",
            }).formatToParts(date);

            const tzPart = parts.find(p => p.type === "timeZoneName");

            const offset = tzPart?.value ?? timezone;

            return `${dateStr} (${offset})`;
        } catch {
            return `${dateStr} (${timezone})`;
        }
    }

    private buildUpdateChangesMessage(
        updateDTO: UpdateMeetingDTO,
        meetingAfter: Meeting,
        previousValues: MeetingPreviousValuesDTO,
        meetingTitle: string
    ): { plain: string; html: string } {
        const isUrl = (s: string) => /^https?:\/\/\S+/i.test(String(s).trim());

        const dateChanged =
            updateDTO.date &&
            new Date(previousValues.date).getTime() !== new Date(meetingAfter.date).getTime();
        const timezoneChanged =
            updateDTO.timezone && previousValues.timezone !== meetingAfter.timezone;
        const locationChanged =
            updateDTO.location && previousValues.location !== meetingAfter.location;
        const durationChanged =
            updateDTO.duration && previousValues.duration !== meetingAfter.duration;
        const statusChangedToCancelled =
            updateDTO.status &&
            previousValues.status !== meetingAfter.status &&
            meetingAfter.status === MeetingStatus.CANCELLED;

        const lines: string[] = [];
        const htmlLines: string[] = [];

        if (statusChangedToCancelled) {
            lines.push("*** The event has been cancelled. ***");
            htmlLines.push(
                '<p style="color: #c0392b; font-weight: 700; font-size: 1.05em;">The event has been cancelled.</p>'
            );
        }

        const addField = (
            label: string,
            currentValue: string,
            changed: boolean,
            isLink = false
        ) => {
            const plainVal = changed ? `** ${currentValue} ** (updated)` : currentValue;
            lines.push(`• ${label}: ${plainVal}`);

            const escaped = this.escapeHtmlEmail(currentValue);
            const htmlVal = isLink
                ? `<a href="${escaped}" style="color: #00A3FF;">${escaped}</a>`
                : escaped;
            const wrapped = changed ? `<strong>${htmlVal}</strong>` : htmlVal;

            htmlLines.push(`<p><strong>${label}:</strong> ${wrapped}</p>`);
        };

        const dateTimeLabel = "Date and time";

        const dateTimeValue = this.formatDateWithTimezoneOffset(
            meetingAfter.date,
            meetingAfter.timezone
        );

        const dateTimeChanged = dateChanged || timezoneChanged;
        addField(dateTimeLabel, dateTimeValue, dateTimeChanged);

        addField("Location", meetingAfter.location, locationChanged, isUrl(meetingAfter.location));

        addField("Duration (min)", `${meetingAfter.duration} min`, durationChanged);

        const calendarReAddMessage =
            "If you added this event to your calendar, please visit the website to add it again with the updated details.";

        if (locationChanged || dateTimeChanged) {
            lines.push("", calendarReAddMessage);
            htmlLines.push(
                `<p style="margin-top: 1em;">${this.escapeHtmlEmail(calendarReAddMessage)}</p>`
            );
        }

        const intro = `Changes to the meeting "${meetingTitle}":`;

        const plain = [intro, "", ...lines].join("\n");

        const html = `<p>${this.escapeHtmlEmail(intro)}</p>${htmlLines.join("")}`;

        return { plain, html };
    }

    private escapeHtmlEmail(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private async sendUpdateNotificationToSubscriber(
        meetingId: string,
        subscriber: MeetingSubscription,
        notificationType: NotificationType,
        emailSubject: string,
        emailBody: string,
        emailHtmlBody?: string
    ): Promise<void> {
        try {
            await this.notificationsService.sendEmail({
                to: subscriber.email,
                subject: emailSubject,
                body: emailBody,
                htmlBody: emailHtmlBody,
            });

            await this.createNotificationRecord(
                meetingId,
                subscriber.profile_id,
                subscriber.email,
                notificationType
            );
        } catch (error) {
            this.logger.warn(
                `Failed to send ${notificationType} email to ${subscriber.email}: ${(error as Error)?.message}`
            );
        }
    }

    private async createNotificationRecord(
        meetingId: string,
        profileId: string | null,
        email: string,
        type: NotificationType,
        sentBy: string | null = null
    ): Promise<void> {
        try {
            const notification = this.meetingNotificationRepository.create({
                meeting_id: meetingId,
                profile_id: profileId,
                email,
                type,
                sent_at: new Date(),
                sent_by: sentBy,
            });

            await this.meetingNotificationRepository.save(notification);
        } catch (error) {
            return this.handleError(error, "Error creating notification record");
        }
    }

    private validatePagination(page: number, limit: number): void {
        if (limit < 10 || limit > 100) {
            throw new ValidationError("Limit must be between 10 and 100");
        }

        if (page < 1) {
            throw new ValidationError("Page must be greater than 0");
        }
    }

    private handleError(error: any, message: string): never {
        if (error instanceof QueryFailedError) {
            throw new DatabaseError(`${message}: ${error.message}`);
        }

        if (error instanceof DomainError) {
            throw error;
        }

        throw new Error(error.message);
    }
}
