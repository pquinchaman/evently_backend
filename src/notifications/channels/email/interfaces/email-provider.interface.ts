export interface EmailPayload {
    to: string | string[];
    subject: string;
    html: string;
    from?: string;
}

export interface IEmailProvider {
    send(payload: EmailPayload): Promise<void>;
}

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
