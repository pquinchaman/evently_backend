import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from './channels/email/email.service';
import { EmailPayload } from './channels/email/interfaces/email-provider.interface';

@Injectable()
export class NotificationsService {
    private readonly frontendUrl: string;

    constructor(
        private readonly email: EmailService,
        config: ConfigService,
    ) {
        this.frontendUrl = config.getOrThrow<string>('FRONTEND_URL');
    }

    sendEmail(payload: EmailPayload): Promise<void> {
        return this.email.send(payload);
    }

    sendEventClaimVerificationCode(
        to: string,
        eventTitle: string,
        code: string,
        expiresInMinutes: number,
    ): Promise<void> {
        return this.email.send({
            to,
            subject: `Tu código para reclamar "${eventTitle}"`,
            html: `
                <p>Hola,</p>
                <p>Alguien solicitó reclamar el evento <strong>"${eventTitle}"</strong> usando este correo como contacto.</p>
                <p>Si sos el organizador, usá este código para completar el proceso:</p>
                <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center;">${code}</p>
                <p>Este código expira en <strong>${expiresInMinutes} minutos</strong>.</p>
                <p>Si no reconocés esta solicitud, ignorá este mensaje.</p>
            `,
        });
    }

    sendEventClaimedPreviousOwner(
        to: string,
        eventTitle: string,
        newOwnerName: string,
    ): Promise<void> {
        return this.email.send({
            to,
            subject: `La propiedad de "${eventTitle}" fue transferida`,
            html: `
                <p>Hola,</p>
                <p>El evento <strong>"${eventTitle}"</strong> fue reclamado por <strong>${newOwnerName}</strong> y ya no está asociado a tu cuenta.</p>
                <p>Si creés que esto es un error, contactá a soporte.</p>
            `,
        });
    }

    sendEventOwnershipTransferred(
        to: string,
        eventTitle: string,
        eventId: string,
    ): Promise<void> {
        const eventUrl = `${this.frontendUrl}/events/${eventId}`;

        return this.email.send({
            to,
            subject: `Ahora sos el dueño del evento "${eventTitle}"`,
            html: `
                <p>Hola,</p>
                <p>La propiedad del evento <strong>"${eventTitle}"</strong> fue transferida a tu cuenta.</p>
                <p>Ahora tenés acceso completo para gestionar el evento.</p>
                <p>
                    <a href="${eventUrl}" style="
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #4F46E5;
                        color: white;
                        text-decoration: none;
                        border-radius: 6px;
                        font-weight: bold;
                    ">Ver evento</a>
                </p>
            `,
        });
    }

    sendWorkspaceMemberInvitation(
        to: string,
        workspaceName: string,
        inviterName: string,
        acceptToken: string,
    ): Promise<void> {
        const acceptUrl = `${this.frontendUrl}/invitations/workspace/accept?token=${acceptToken}`;

        return this.email.send({
            to,
            subject: `${inviterName} te invitó a unirte a "${workspaceName}"`,
            html: `
                <p>Hola,</p>
                <p><strong>${inviterName}</strong> te ha invitado a unirte al workspace <strong>"${workspaceName}"</strong>.</p>
                <p>
                    <a href="${acceptUrl}" style="
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #4F46E5;
                        color: white;
                        text-decoration: none;
                        border-radius: 6px;
                        font-weight: bold;
                    ">Aceptar invitación</a>
                </p>
                <p>O copiá este enlace en tu navegador:</p>
                <p>${acceptUrl}</p>
                <p>Este enlace expira en 7 días.</p>
            `,
        });
    }

    sendEventCollaboratorInvitation(
        to: string,
        eventTitle: string,
        inviterName: string,
        acceptToken: string,
    ): Promise<void> {
        const acceptUrl = `${this.frontendUrl}/invitations/event/accept?token=${acceptToken}`;

        return this.email.send({
            to,
            subject: `${inviterName} te invitó a colaborar en "${eventTitle}"`,
            html: `
                <p>Hola,</p>
                <p><strong>${inviterName}</strong> te ha invitado a colaborar en el evento <strong>"${eventTitle}"</strong>.</p>
                <p>
                    <a href="${acceptUrl}" style="
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #4F46E5;
                        color: white;
                        text-decoration: none;
                        border-radius: 6px;
                        font-weight: bold;
                    ">Aceptar invitación</a>
                </p>
                <p>O copiá este enlace en tu navegador:</p>
                <p>${acceptUrl}</p>
                <p>Este enlace expira en 7 días.</p>
            `,
        });
    }
}
