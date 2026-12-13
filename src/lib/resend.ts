import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;

export const resend = resendApiKey ? new Resend(resendApiKey) : null;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://pedrofigueirabarbearia.com.br";
const DEFAULT_FROM =
  process.env.RESEND_FROM || "Pedro Figueira Barbearia <agendamento@pedrofigueirabarbearia.com.br>";
const LOGO_URL = `${SITE_URL}/brand/pedro-figueira-square-512.png?v=pf-2026-v2`;

const FONT_SERIF = `'Cormorant Garamond', Georgia, 'Times New Roman', serif`;
const FONT_SANS = `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPriceBRL(value: number): string {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

interface DetailItem {
  label: string;
  value: string;
  highlight?: boolean;
}

function renderDetailTable(rows: DetailItem[]): string {
  const rowsHtml = rows
    .map((row, idx) => {
      const isLast = idx === rows.length - 1;
      const borderStyle = isLast ? "border-bottom: none;" : "border-bottom: 1px solid #1E2430;";
      const valueColor = row.highlight ? "#F3D38C" : "#F3F4F6";
      const valueWeight = row.highlight ? "700" : "500";
      return `
        <tr>
          <td style="padding: 13px 0; ${borderStyle} font-family: ${FONT_SANS}; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #9CA3AF; vertical-align: top; width: 42%;">
            ${escapeHtml(row.label)}
          </td>
          <td style="padding: 13px 0; ${borderStyle} font-family: ${FONT_SANS}; font-size: 14px; font-weight: ${valueWeight}; color: ${valueColor}; text-align: right; vertical-align: top; width: 58%;">
            ${escapeHtml(row.value)}
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #10141C; border: 1px solid #2A2418; border-radius: 16px; margin: 24px 0;">
      <tr>
        <td style="padding: 8px 22px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${rowsHtml}
          </table>
        </td>
      </tr>
    </table>
  `;
}

function buildEmailLayout({
  documentTitle,
  preheader,
  eyebrow,
  headline,
  badgeText,
  badgeTone = "gold",
  introHtml,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footnoteHtml = "",
}: {
  documentTitle: string;
  preheader: string;
  eyebrow: string;
  headline: string;
  badgeText?: string;
  badgeTone?: "gold" | "emerald";
  introHtml: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footnoteHtml?: string;
}): string {
  const year = new Date().getFullYear();
  const badgeStyles =
    badgeTone === "emerald"
      ? "background-color: #0B251D; border: 1px solid #1E5A45; color: #6EE7B7;"
      : "background-color: #1F190D; border: 1px solid #594420; color: #F3D38C;";

  return `<!DOCTYPE html>
<html lang="pt-BR" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
    body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    img { border: 0; outline: none; text-decoration: none; display: block; }
    @media only screen and (max-width: 620px) {
      .email-shell { padding: 20px 10px !important; }
      .email-card-pad { padding: 28px 20px !important; }
      .headline { font-size: 26px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #050608; color: #F9FAFB; font-family: ${FONT_SANS};">
  <!-- Preheader oculto exibido na prévia da caixa de entrada -->
  <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: #050608;">
    ${escapeHtml(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #050608;">
    <tr>
      <td align="center" class="email-shell" style="padding: 40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #0B0E14; border: 1px solid #3D311B; border-radius: 24px; overflow: hidden; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.75);">
          <!-- Barra dourada superior -->
          <tr>
            <td style="height: 4px; background: linear-gradient(90deg, #8F6B29 0%, #F3D38C 50%, #8F6B29 100%); font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <tr>
            <td class="email-card-pad" style="padding: 40px 36px 36px 36px;">
              <!-- Cabeçalho com Logomarca Oficial -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding-bottom: 18px;">
                    <a href="${SITE_URL}" target="_blank" style="text-decoration: none; display: inline-block;">
                      <img src="${LOGO_URL}" alt="Pedro Figueira Barbearia" width="88" height="88" style="width: 88px; height: 88px; border-radius: 999px; border: 2px solid #DFBA73; background-color: #050608; margin: 0 auto;" />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-family: ${FONT_SERIF}; font-size: 26px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #FFFFFF; line-height: 1.2;">
                    Pedro Figueira
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 6px; font-family: ${FONT_SANS}; font-size: 11px; font-weight: 600; letter-spacing: 0.24em; text-transform: uppercase; color: #DFBA73;">
                    ${escapeHtml(eyebrow)}
                  </td>
                </tr>
              </table>

              <!-- Divisor dourado sutil -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0;">
                <tr>
                  <td style="height: 1px; background: linear-gradient(90deg, transparent 0%, #3E331D 50%, transparent 100%); font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>

              <!-- Selo e Título -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${
                  badgeText
                    ? `<tr>
                        <td align="center" style="padding-bottom: 16px;">
                          <span style="display: inline-block; ${badgeStyles} font-family: ${FONT_SANS}; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; padding: 7px 16px; border-radius: 999px;">
                            ${escapeHtml(badgeText)}
                          </span>
                        </td>
                      </tr>`
                    : ""
                }
                <tr>
                  <td align="center" class="headline" style="font-family: ${FONT_SERIF}; font-size: 30px; font-weight: 700; color: #FFFFFF; line-height: 1.2; padding-bottom: 12px;">
                    ${escapeHtml(headline)}
                  </td>
                </tr>
                <tr>
                  <td style="font-family: ${FONT_SANS}; font-size: 15px; line-height: 1.7; color: #D1D5DB; text-align: center;">
                    ${introHtml}
                  </td>
                </tr>
              </table>

              <!-- Conteúdo específico -->
              ${bodyHtml}

              <!-- Botão principal -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 12px 0;">
                <tr>
                  <td align="center">
                    <a href="${escapeHtml(ctaUrl)}" target="_blank" style="display: inline-block; background-color: #DFBA73; background: linear-gradient(135deg, #F5D799 0%, #DFBA73 55%, #B88B38 100%); color: #050608; font-family: ${FONT_SANS}; font-size: 13px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; text-decoration: none; padding: 16px 36px; border-radius: 12px;">
                      ${escapeHtml(ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>

              ${footnoteHtml}
            </td>
          </tr>

          <!-- Rodapé institucional -->
          <tr>
            <td style="background-color: #07090D; border-top: 1px solid #1C202B; padding: 24px 28px; text-align: center;">
              <p style="margin: 0 0 6px 0; font-family: ${FONT_SANS}; font-size: 12px; font-weight: 600; color: #DFBA73; letter-spacing: 0.06em;">
                Pedro Figueira Barbearia · Tradição, Precisão &amp; Estilo
              </p>
              <p style="margin: 0 0 10px 0; font-family: ${FONT_SANS}; font-size: 12px; color: #9CA3AF; line-height: 1.6;">
                Unidade Matriz: Av. General Mello, 2602 — Campos Elíseos, Cuiabá - MT<br>
                Unidade Filial: Av. General Melo, 1527 — Pico do Amor, Cuiabá - MT
              </p>
              <p style="margin: 0; font-family: ${FONT_SANS}; font-size: 11px; color: #6B7280;">
                <a href="${SITE_URL}" target="_blank" style="color: #9CA3AF; text-decoration: underline;">pedrofigueirabarbearia.com.br</a>
                &nbsp;&middot;&nbsp;
                <a href="https://www.instagram.com/pedrofigueirabarbearia/" target="_blank" style="color: #9CA3AF; text-decoration: underline;">@pedrofigueirabarbearia</a>
                &nbsp;&middot;&nbsp;
                &copy; ${year}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Confirmação de Agendamento Enviada para o Cliente
 */
export async function sendAppointmentConfirmationEmail({
  to,
  clientName,
  barberName,
  serviceName,
  servicePrice,
  serviceDuration,
  appointmentDate,
  appointmentTime,
  paymentMethod,
  clientEmail,
  clientPassword,
}: {
  to: string;
  clientName: string;
  barberName: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  appointmentDate: string;
  appointmentTime: string;
  paymentMethod: string;
  clientEmail: string;
  clientPassword?: string;
}) {
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY não configurada. Simulação de confirmação para:", to);
    return { success: true, simulated: true };
  }

  const formattedPrice = formatPriceBRL(servicePrice);
  const detailsHtml = renderDetailTable([
    { label: "Serviço", value: serviceName, highlight: true },
    { label: "Data", value: appointmentDate },
    { label: "Horário", value: appointmentTime, highlight: true },
    { label: "Profissional", value: barberName },
    { label: "Valor e Duração", value: `${formattedPrice} · ${serviceDuration} min`, highlight: true },
    { label: "Pagamento", value: `${paymentMethod} (no atendimento)` },
    { label: "Unidade", value: "Matriz · Av. General Mello, 2602, Campos Elíseos" },
  ]);

  const accessBoxHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #16130B; border: 1px dashed #695023; border-radius: 14px; margin: 8px 0 4px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <p style="margin: 0 0 6px 0; font-family: ${FONT_SANS}; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #F3D38C;">
            Seu Acesso ao Painel do Cliente
          </p>
          <p style="margin: 0 0 10px 0; font-family: ${FONT_SANS}; font-size: 13px; color: #D1D5DB; line-height: 1.55;">
            Acompanhe seu histórico, confirme detalhes ou solicite reagendamento direto pelo painel:
          </p>
          <p style="margin: 0; font-family: ${FONT_SANS}; font-size: 13px; color: #F9FAFB; line-height: 1.7;">
            <strong style="color: #DFBA73;">E-mail:</strong> ${escapeHtml(clientEmail)}
            ${
              clientPassword
                ? `<br><strong style="color: #DFBA73;">Senha inicial:</strong> ${escapeHtml(clientPassword)}`
                : ""
            }
          </p>
        </td>
      </tr>
    </table>
  `;

  const html = buildEmailLayout({
    documentTitle: "Agendamento Confirmado — Pedro Figueira Barbearia",
    preheader: `Horário confirmado: ${serviceName} com ${barberName} em ${appointmentDate} às ${appointmentTime}.`,
    eyebrow: "Unidade Matriz · Campos Elíseos",
    badgeText: "✓ Agendamento Confirmado",
    badgeTone: "emerald",
    headline: `Olá, ${clientName}!`,
    introHtml: `Seu horário na <strong style="color: #FFFFFF;">Pedro Figueira Barbearia</strong> foi reservado com sucesso. Tudo está preparado para recebê-lo com pontualidade e excelência.`,
    bodyHtml: detailsHtml + accessBoxHtml,
    ctaLabel: "Acessar Meu Painel",
    ctaUrl: `${SITE_URL}/painel-cliente`,
    footnoteHtml: `
      <p style="margin: 18px 0 0 0; font-family: ${FONT_SANS}; font-size: 12px; color: #9CA3AF; text-align: center; line-height: 1.6;">
        Ambiente climatizado · Café expresso e bebidas cortesia · Em caso de imprevisto, acesse seu painel com antecedência.
      </p>
    `,
  });

  const text = [
    `Olá, ${clientName}!`,
    ``,
    `Seu agendamento na Pedro Figueira Barbearia (Unidade Matriz) foi confirmado:`,
    `- Serviço: ${serviceName}`,
    `- Data: ${appointmentDate} às ${appointmentTime}`,
    `- Profissional: ${barberName}`,
    `- Valor: ${formattedPrice} (${serviceDuration} min)`,
    `- Pagamento: ${paymentMethod} (no atendimento)`,
    `- Endereço: Av. General Mello, 2602 — Campos Elíseos, Cuiabá - MT`,
    ``,
    `Acesse seu painel em: ${SITE_URL}/painel-cliente`,
    `E-mail de acesso: ${clientEmail}`,
    clientPassword ? `Senha inicial: ${clientPassword}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_FROM,
      to,
      subject: `Agendamento Confirmado · ${appointmentDate} às ${appointmentTime} — Pedro Figueira Barbearia`,
      html,
      text,
    });

    if (error) {
      console.error("Erro Resend envio confirmação:", error);
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    console.error("Exceção Resend confirmação:", err);
    return { success: false, error: err.message || String(err) };
  }
}

/**
 * 2. Notificação Imediata de Novo Agendamento Enviada para o Barbeiro / Gestor
 */
export async function sendNewBookingNotificationToBarber({
  to,
  barberEmail,
  barberName,
  clientName,
  clientEmail,
  clientPhone,
  serviceName,
  servicePrice,
  appointmentDate,
  appointmentTime,
  paymentMethod,
}: {
  to?: string;
  barberEmail?: string;
  barberName: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  serviceName: string;
  servicePrice: number;
  appointmentDate: string;
  appointmentTime: string;
  paymentMethod: string;
}) {
  const recipient = to || barberEmail || "pedrofigueirabarbearia@gmail.com";
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY não configurada. Simulação de notificação para barbeiro:", recipient);
    return { success: true, simulated: true };
  }

  const formattedPrice = formatPriceBRL(servicePrice);
  const detailsHtml = renderDetailTable([
    { label: "Cliente", value: clientName, highlight: true },
    { label: "WhatsApp", value: clientPhone || "Não informado" },
    { label: "E-mail", value: clientEmail || "Não informado" },
    { label: "Serviço", value: `${serviceName} (${formattedPrice})`, highlight: true },
    { label: "Data", value: appointmentDate },
    { label: "Horário", value: appointmentTime, highlight: true },
    { label: "Pagamento", value: paymentMethod },
  ]);

  const html = buildEmailLayout({
    documentTitle: "Novo Agendamento — Pedro Figueira Barbearia",
    preheader: `Novo cliente na agenda: ${clientName} para ${serviceName} em ${appointmentDate} às ${appointmentTime}.`,
    eyebrow: "Agenda Profissional · Unidade Matriz",
    badgeText: "Novo Horário Reservado",
    badgeTone: "gold",
    headline: `Olá, ${barberName}!`,
    introHtml: `Um novo agendamento acabou de entrar na sua agenda da <strong style="color: #FFFFFF;">Unidade Matriz</strong>. Confira os detalhes abaixo:`,
    bodyHtml: detailsHtml,
    ctaLabel: "Abrir Minha Agenda",
    ctaUrl: `${SITE_URL}/dashboard/agenda`,
    footnoteHtml: `
      <p style="margin: 16px 0 0 0; font-family: ${FONT_SANS}; font-size: 12px; color: #9CA3AF; text-align: center;">
        Você pode concluir, editar ou remarcar este atendimento diretamente pelo painel administrativo.
      </p>
    `,
  });

  const text = [
    `Olá, ${barberName}!`,
    ``,
    `Novo agendamento recebido na Unidade Matriz:`,
    `- Cliente: ${clientName}`,
    `- WhatsApp: ${clientPhone || "Não informado"}`,
    `- E-mail: ${clientEmail || "Não informado"}`,
    `- Serviço: ${serviceName} (${formattedPrice})`,
    `- Data e Horário: ${appointmentDate} às ${appointmentTime}`,
    `- Pagamento: ${paymentMethod}`,
    ``,
    `Abrir agenda: ${SITE_URL}/dashboard/agenda`,
  ].join("\n");

  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_FROM,
      to: recipient,
      subject: `Novo Agendamento: ${clientName} · ${appointmentDate} às ${appointmentTime}`,
      html,
      text,
    });

    if (error) {
      console.error("Erro Resend notificação barbeiro:", error);
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    console.error("Exceção Resend notificação barbeiro:", err);
    return { success: false, error: err.message || String(err) };
  }
}

/**
 * 3. Recuperação de Senha Segura
 */
export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}) {
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY não configurada. Simulação para:", to, "| Link:", resetUrl);
    return { success: true, simulated: true, message: "Envio simulado com sucesso." };
  }

  const linkFallbackHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #10141C; border: 1px solid #2A2418; border-radius: 14px; margin: 22px 0 6px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <p style="margin: 0 0 8px 0; font-family: ${FONT_SANS}; font-size: 12px; font-weight: 600; color: #D1D5DB;">
            Caso o botão não abra automaticamente, copie e cole este link no navegador:
          </p>
          <p style="margin: 0; font-family: ${FONT_SANS}; font-size: 12px; color: #F3D38C; word-break: break-all; line-height: 1.5;">
            <a href="${escapeHtml(resetUrl)}" target="_blank" style="color: #F3D38C; text-decoration: underline;">${escapeHtml(resetUrl)}</a>
          </p>
        </td>
      </tr>
    </table>
  `;

  const html = buildEmailLayout({
    documentTitle: "Redefinição de Senha — Pedro Figueira Barbearia",
    preheader: "Recebemos uma solicitação para criar uma nova senha de acesso à sua conta na Pedro Figueira Barbearia.",
    eyebrow: "Segurança da Conta · Acesso Exclusivo",
    badgeText: "Solicitação de Nova Senha",
    badgeTone: "gold",
    headline: `Olá, ${name}!`,
    introHtml: `Recebemos um pedido para redefinir a senha da sua conta na <strong style="color: #FFFFFF;">Pedro Figueira Barbearia</strong>. Clique no botão abaixo para cadastrar uma nova senha com segurança.`,
    bodyHtml: linkFallbackHtml,
    ctaLabel: "Redefinir Minha Senha",
    ctaUrl: resetUrl,
    footnoteHtml: `
      <p style="margin: 20px 0 0 0; font-family: ${FONT_SANS}; font-size: 12px; color: #9CA3AF; text-align: center; line-height: 1.7;">
        Este link pessoal expira automaticamente em <strong style="color: #E5E7EB;">1 hora</strong> e pode ser usado apenas uma vez.<br>
        Se você não solicitou esta alteração, basta ignorar esta mensagem — sua senha atual continua protegida.
      </p>
    `,
  });

  const text = [
    `Olá, ${name}!`,
    ``,
    `Recebemos uma solicitação para redefinir sua senha de acesso na Pedro Figueira Barbearia.`,
    `Para criar uma nova senha, acesse o link abaixo (válido por 1 hora e de uso único):`,
    ``,
    resetUrl,
    ``,
    `Se você não solicitou esta alteração, pode ignorar este e-mail com segurança.`,
  ].join("\n");

  try {
    const { data, error } = await resend.emails.send({
      from: DEFAULT_FROM,
      to,
      subject: "Redefinição de Senha · Pedro Figueira Barbearia",
      html,
      text,
    });

    if (error) {
      console.error("Erro retornado pelo Resend:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: any) {
    console.error("Exceção ao enviar via Resend:", err);
    return { success: false, error: err.message || String(err) };
  }
}
