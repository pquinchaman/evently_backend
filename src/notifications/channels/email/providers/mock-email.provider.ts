import { Injectable, Logger } from '@nestjs/common';
import { EmailPayload, IEmailProvider } from '../interfaces/email-provider.interface';

@Injectable()
export class MockEmailProvider implements IEmailProvider {
    private readonly logger = new Logger(MockEmailProvider.name);
    readonly sentEmails: EmailPayload[] = [];

    async send(payload: EmailPayload): Promise<void> {
        this.sentEmails.push(payload);
        this.logger.debug(`[MOCK] Email to=${JSON.stringify(payload.to)} subject="${payload.subject}"`);
    }
}
