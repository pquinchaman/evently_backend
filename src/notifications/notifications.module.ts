import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationsService } from './notifications.service';
import { EmailService } from './channels/email/email.service';
import { EMAIL_PROVIDER } from './channels/email/interfaces/email-provider.interface';
import { ResendEmailProvider } from './channels/email/providers/resend-email.provider';
import { MockEmailProvider } from './channels/email/providers/mock-email.provider';

@Global()
@Module({
    providers: [
        {
            provide: EMAIL_PROVIDER,
            useFactory: (config: ConfigService) => {
                const env = config.get<string>('NODE_ENV');
                return env === 'local' ? new MockEmailProvider() : new ResendEmailProvider(config);
            },
            inject: [ConfigService],
        },
        EmailService,
        NotificationsService,
    ],
    exports: [NotificationsService],
})
export class NotificationsModule {}
