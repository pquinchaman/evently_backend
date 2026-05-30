import { Inject, Injectable } from '@nestjs/common';
import { EMAIL_PROVIDER, EmailPayload, IEmailProvider } from './interfaces/email-provider.interface';

@Injectable()
export class EmailService {
    constructor(
        @Inject(EMAIL_PROVIDER)
        private readonly provider: IEmailProvider,
    ) {}

    send(payload: EmailPayload): Promise<void> {
        return this.provider.send(payload);
    }
}
