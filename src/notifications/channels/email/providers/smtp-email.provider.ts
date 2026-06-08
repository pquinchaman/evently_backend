import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { EmailPayload, IEmailProvider } from '../interfaces/email-provider.interface';

@Injectable()
export class SmtpEmailProvider implements IEmailProvider {
    private readonly transporter: nodemailer.Transporter;
    private readonly defaultFrom: string;
    private readonly logger = new Logger(SmtpEmailProvider.name);

    constructor(config: ConfigService) {
        this.transporter = nodemailer.createTransport({
            host: config.get<string>('SMTP_HOST', 'localhost'),
            port: config.get<number>('SMTP_PORT', 1025),
            secure: false,
            ignoreTLS: true,
        });

        this.defaultFrom = config.get<string>(
            'EMAIL_FROM_ADDRESS',
            'Evently <noreply@evently.local>',
        );
    }

    async send(payload: EmailPayload): Promise<void> {
        const info = await this.transporter.sendMail({
            from: payload.from ?? this.defaultFrom,
            to: Array.isArray(payload.to) ? payload.to.join(', ') : payload.to,
            subject: payload.subject,
            html: payload.html,
        });

        this.logger.debug(
            `[SMTP] Email enviado — to=${JSON.stringify(payload.to)} subject="${payload.subject}" messageId=${info.messageId}`,
        );
    }
}
