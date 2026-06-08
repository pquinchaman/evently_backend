import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EmailPayload, IEmailProvider } from '../interfaces/email-provider.interface';

@Injectable()
export class ResendEmailProvider implements IEmailProvider {
    private readonly client: Resend;
    private readonly defaultFrom: string;
    private readonly logger = new Logger(ResendEmailProvider.name);

    constructor(private readonly config: ConfigService) {
        this.client = new Resend(config.getOrThrow<string>('RESEND_API_KEY'));
        this.defaultFrom = config.getOrThrow<string>('EMAIL_FROM_ADDRESS');
    }

    async send(payload: EmailPayload): Promise<void> {
        const { error } = await this.client.emails.send({
            from: payload.from ?? this.defaultFrom,
            to: payload.to,
            subject: payload.subject,
            html: payload.html,
        });

        if (error) {
            this.logger.error(`Resend error: ${error.message}`, error);
            throw new Error(`Failed to send email: ${error.message}`);
        }
    }
}
