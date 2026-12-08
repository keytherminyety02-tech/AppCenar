const nodemailer = require("nodemailer");

// ---------------------------------------------------------------
// Transporte personalizado de Nodemailer que envía por la API de Brevo
// (Railway bloquea el SMTP, por eso se usa HTTPS)
// ---------------------------------------------------------------
const brevoTransport = {
  name: "brevo-api",
  version: "1.0.0",
  send: async (mail, callback) => {
    try {
      const { to, subject, html } = mail.data;

      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: {
            name: process.env.MAIL_FROM_NAME,
            email: process.env.MAIL_FROM_EMAIL,
          },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        return callback(new Error(result.message || "Error al enviar el correo con Brevo"));
      }

      callback(null, { messageId: result.messageId });
    } catch (error) {
      callback(error);
    }
  },
};

const transporter = nodemailer.createTransport(brevoTransport);

// ---------------------------------------------------------------
// Plantilla base de los correos
// ---------------------------------------------------------------
const buildTemplate = (title, message, buttonText, link) => `
  <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;">
    <div style="background: #dc3545; color: #fff; padding: 20px; text-align: center;">
      <h2 style="margin: 0;">AppCenar</h2>
    </div>
    <div style="padding: 25px; color: #333;">
      <h3>${title}</h3>
      <p>${message}</p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${link}" style="background: #dc3545; color: #fff; padding: 12px 25px; text-decoration: none; border-radius: 6px;">
          ${buttonText}
        </a>
      </p>
      <p style="font-size: 12px; color: #888;">Si el botón no funciona, copia este enlace en tu navegador:<br>${link}</p>
    </div>
  </div>
`;

// ---------------------------------------------------------------
// Enviar cualquier correo
// ---------------------------------------------------------------
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({ to, subject, html });
    console.log(`Correo enviado a ${to}`);
    return true;
  } catch (error) {
    console.error("Error enviando correo:", error.message);
    return false;
  }
};

// ---------------------------------------------------------------
// Correo para activar la cuenta
// ---------------------------------------------------------------
const sendActivationEmail = (user, token) => {
  const link = `${process.env.APP_URL}/activate/${token}`;
  const name = user.firstName || user.commerceName || user.userName;

  const html = buildTemplate(
    `¡Hola ${name}!`,
    "Gracias por registrarte en AppCenar. Para activar tu cuenta haz clic en el siguiente botón:",
    "Activar mi cuenta",
    link
  );

  return sendEmail(user.email, "Activa tu cuenta de AppCenar", html);
};

// ---------------------------------------------------------------
// Correo para restablecer la contraseña
// ---------------------------------------------------------------
const sendResetPasswordEmail = (user, token) => {
  const link = `${process.env.APP_URL}/reset-password/${token}`;
  const name = user.firstName || user.commerceName || user.userName;

  const html = buildTemplate(
    `Hola ${name}`,
    "Recibimos una solicitud para restablecer tu contraseña. Haz clic en el botón para crear una nueva. Si no fuiste tú, ignora este correo.",
    "Restablecer contraseña",
    link
  );

  return sendEmail(user.email, "Restablece tu contraseña de AppCenar", html);
};

module.exports = { sendEmail, sendActivationEmail, sendResetPasswordEmail };