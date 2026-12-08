"use strict";
const nodemailer = require("nodemailer");
const { escape } = require("html-escaper");
const { htmlToText } = require("html-to-text");

function renderTemplate(template, data) {
  const name = escape(String(data.name || ""));
  const url = escape(String(data.url || ""));
  const email = escape(String(data.email || ""));

  if (template === "resetPassword") {
    return `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;">
        <h2>Գաղտնաբառի վերականգնում</h2>
        <p>Բարև ${name || "օգտատեր"},</p>
        <p>Գաղտնաբառը վերականգնելու համար սեղմեք ներքևի հղումը (գործում է 10 րոպե).</p>
        <p><a href="${url}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Վերականգնել գաղտնաբառը</a></p>
      </div>`;
  }

  if (template === "subscribe") {
    return `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;">
        <h2>Բարի գալուստ MG Drive</h2>
        <p>Շնորհակալություն բաժանորդագրվելու համար (${email})։</p>
        <p><a href="${url}">Այցելել կայք</a></p>
      </div>`;
  }

  if (template === "registerCourse") {
    const regName = escape(String(data.name || ""));
    const phone = escape(String(data.phone || ""));
    return `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;">
        <h2>Նոր գրանցում դասընթացի համար</h2>
        <p>Անուն՝ ${regName}</p>
        <p>Հեռախոս՝ ${phone}</p>
        <p><a href="${url}">Բացել ադմին պանելը</a></p>
      </div>`;
  }

  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;">
      <h2>MG Drive</h2>
      <p>Բարև ${name || email},</p>
      ${url ? `<p><a href="${url}">${url}</a></p>` : ""}
    </div>`;
}

class Email {
  constructor(user, url, data = {}) {
    this.user = user || {};
    this.to = this.user.email || process.env.EMAIL_FROM_EMAIL;
    this.url = url;
    this.data = data;
    const fromName = process.env.EMAIL_FROM_NAME || "MG-Drive";
    const fromEmail = process.env.EMAIL_FROM_EMAIL;
    if (!fromEmail) {
      throw new Error("EMAIL_FROM_EMAIL is not defined");
    }
    this.from = `${fromName} <${fromEmail}>`;
  }

  newTransport() {
    const host = process.env.EMAIL_HOST;
    const port = Number(process.env.EMAIL_PORT || 465);
    const isGmail = !host || host.toLowerCase().includes("gmail.com");
    return nodemailer.createTransport({
      ...(isGmail ? { service: "gmail" } : {}),
      ...(host ? { host } : {}),
      port,
      secure: port === 465,
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  async send(template, subject) {
    const html = renderTemplate(template, {
      name: this.user.name || "",
      email: this.user.email || "",
      url: this.url || "",
      ...this.data,
    });
    await this.newTransport().sendMail({
      from: this.from,
      to: this.to,
      subject,
      html,
      text: htmlToText(html),
    });
  }

  async sendRegister() {
    await this.send("register", "Նոր գրանցում");
  }

  async sendPasswordReset() {
    await this.send("resetPassword", "Գաղտնաբառի վերականգնում");
  }

  async sendCheckout() {
    await this.send("checkout", "Նոր պատվեր");
  }
}

module.exports = Email;
