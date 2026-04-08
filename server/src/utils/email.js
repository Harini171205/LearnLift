import nodemailer from "nodemailer";

const getTransporter = () => {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || process.env.GMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error("SMTP credentials are missing. Set SMTP_USER/SMTP_PASS or GMAIL_USER/GMAIL_APP_PASSWORD.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
};

export const sendMail = async ({ to, subject, text }) => {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || process.env.GMAIL_USER || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to,
    subject,
    text
  });
};
