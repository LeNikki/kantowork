import nodemailer, { Transporter, SendMailOptions, SentMessageInfo } from 'nodemailer';

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;

export const configured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

let transport: Transporter;

if (configured) {
    transport = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
} else {
    transport = nodemailer.createTransport({ jsonTransport: true });
    console.warn(
        '[mailer] SMTP_HOST/SMTP_USER/SMTP_PASS are not set - emails will be ' +
        'printed to the console instead of sent. Set them in .env to send for real.'
    );
}

export const sendMail = async (options: SendMailOptions): Promise<SentMessageInfo> => {
    const info = await transport.sendMail({ from: MAIL_FROM || SMTP_USER, ...options });

    if (!configured) {
        console.log(
            '[mailer] SMTP not configured, printing message instead of sending it.\n' +
            JSON.stringify((info as any).message, null, 2)
        );
    } else {
        console.log(`[mailer] sent "${options.subject}" to ${options.to} (${info.messageId})`);
    }

    return info;
};
