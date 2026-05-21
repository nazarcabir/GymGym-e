import { Resend } from "resend";
import { prisma } from "./db.server";

const resend = new Resend(process.env.RESEND_API_KEY ?? "");

// Test/Sandbox Mode Configuration
const TEST_EMAIL = "nazarcabir114@gmail.com";
const FROM_EMAIL = "onboarding@resend.dev";

// Modern & Premium HTML Email Template Wrapper
const getEmailTemplate = (content: string, title: string) => `
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Outfit', 'Inter', -apple-system, sans-serif; background-color: #000000; color: #ffffff;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #000000; min-height: 100vh;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <!-- Header / Logo -->
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 40px;">
          <tr>
            <td align="center">
              <div style="font-size: 32px; font-weight: 900; letter-spacing: -2px; color: #ffffff; text-decoration: none;">Gym<span style="color: #f59e0b;">gym'e</span></div>
            </td>
          </tr>
        </table>

        <!-- Main Card -->
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #0a0a0a; border: 1px solid #1a1a1a; border-radius: 40px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.5);">
          <tr>
            <td style="padding: 60px 40px;">
              <h1 style="font-size: 28px; font-weight: 800; color: #ffffff; margin: 0 0 20px 0; text-align: center; letter-spacing: -1px;">${title}</h1>
              
              <div style="font-size: 16px; line-height: 1.6; color: #888888; text-align: center; margin-bottom: 40px;">
                ${content}
              </div>

              <!-- Footer Warning -->
              <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #1a1a1a; text-align: center;">
                <p style="font-size: 12px; color: #444444; margin: 0;">Bu işlem sizin tarafınızdan başlatılmadıysa lütfen bu e-postayı dikkate almayınız.</p>
              </div>
            </td>
          </tr>
        </table>

        <!-- Legal Footer -->
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="margin-top: 40px;">
          <tr>
            <td align="center">
              <p style="font-size: 11px; font-weight: 700; color: #222222; text-transform: uppercase; letter-spacing: 2px; margin: 0;">© 2026 Gymgym'e Global. Tüm hakları saklıdır.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

export async function sendEmail({ to, subject, html, text }: { to: string, subject: string, html: string, text: string }) {
  if (resend) {
    try {
      const response = await resend.emails.send({
        from: "Gymgyme <onboarding@resend.dev>",
        to: to,
        subject,
        html,
        text
      });

      console.log("RESEND RESPONSE DATA:", response.data);
      console.log("RESEND RESPONSE ERROR:", response.error);

      if (response.error) {
        console.error("❌ [RESEND API DETAILED ERROR]", response.error);
      } else {
        console.log(`✅ [EMAIL SENT SUCCESS] To: ${to}`);
      }
    } catch (error) {
      console.error("❌ [RESEND SYSTEM ERROR]", error);
    }
  } else {
    console.log(`
    📧 [EMAIL SİMÜLASYONU]
    Kime: ${to}
    Konu: ${subject}
    Text: ${text}
    `);
  }
}

export async function sendPasswordResetEmail(email: string, name: string, code: string) {
  const title = "Doğrulama Kodunuz";
  const content = `
    Merhaba <strong style="color: #ffffff;">${name}</strong>,<br><br>
    Hesap güvenliğiniz için talep ettiğiniz tek kullanımlık doğrulama kodu aşağıdadır:
    
    <div style="background: #000000; border: 1px solid #f59e0b; border-radius: 20px; padding: 30px; margin: 30px 0; text-align: center;">
      <span style="font-size: 42px; font-weight: 900; letter-spacing: 12px; color: #f59e0b; font-family: 'Courier New', monospace;">${code}</span>
    </div>

    <p style="color: #f59e0b; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
      ⚠️ Bu kod 5 dakika içinde geçerliliğini yitirecektir.
    </p>
  `;
  const text = `Merhaba ${name}, Doğrulama kodunuz: ${code}. Bu kod 5 dakika içinde geçerliliğini yitirecektir.`;

  console.log(`
  🔑 [GÜVENLİK KODU OLUŞTURULDU]
  ---------------------------------
  Kullanıcı: ${name} (${email})
  Kod: ${code}
  ---------------------------------
  `);

  await sendEmail({
    to: email,
    subject: "Şifre Sıfırlama Kodunuz - Gymgym'e 🔑",
    html: getEmailTemplate(content, title),
    text
  });
}

export async function sendBookingReminderEmail(booking: any, type: '24h' | '3h') {
  const title = type === '24h' ? "Yarın Antrenman Zamanı" : "Son Hazırlıklarını Yap";
  const content = type === '24h'
    ? `Yarın <strong style="color: #ffffff;">${booking.time}</strong> saatindeki <strong style="color: #ffffff;">${booking.class.name}</strong> dersinde seninle buluşmak için sabırsızlanıyoruz. Disiplinini koru!`
    : `Bugün <strong style="color: #ffffff;">${booking.time}</strong> saatindeki antrenmanına az kaldı. Çantanı hazırla, biz seni bekliyoruz!`;

  const text = type === '24h'
    ? `Yarın ${booking.time} saatindeki ${booking.class.name} dersini hatırlatmak istedik.`
    : `Bugün ${booking.time} saatindeki ${booking.class.name} dersine az kaldı.`;

  await sendEmail({
    to: booking.user.email,
    subject: type === '24h' ? "Antrenman Hatırlatması 💪" : "Antrenman Başlıyor! ⏰",
    html: getEmailTemplate(content, title),
    text
  });
}

export async function sendBookingConfirmationEmail(booking: any) {
  const title = "Rezervasyonun Onaylandı";
  const content = `
    Harika bir seçim <strong style="color: #ffffff;">${booking.user.name}</strong>!<br><br>
    <strong style="color: #ffffff;">${booking.class.name}</strong> dersi için yerin ayrıldı. Antrenman detayları aşağıdadır:<br><br>
    
    <div style="background: #0a0a0a; border: 1px solid #1a1a1a; border-radius: 20px; padding: 25px; margin: 20px 0;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0">
        <tr>
          <td style="padding-bottom: 10px; color: #555555; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Tarih ve Saat</td>
        </tr>
        <tr>
          <td style="color: #ffffff; font-size: 18px; font-weight: 800;">${new Date(booking.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })} @ ${booking.time}</td>
        </tr>
        <tr>
          <td style="padding: 20px 0 10px 0; color: #555555; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Eğitmen</td>
        </tr>
        <tr>
          <td style="color: #f59e0b; font-size: 16px; font-weight: 700;">${booking.class.instructor?.name || "Eğitmen Bilgisi Mevcut Değil"}</td>
        </tr>
      </table>
    </div>

    <p style="color: #888888; font-size: 14px;">
      Antrenmandan 15 dakika önce salonda olmanı öneririz. Şimdiden iyi sporlar!
    </p>

    <div style="margin-top: 30px; text-align: center;">
      <a href="https://gymgyme.com/dashboard" style="display: inline-block; background-color: #f59e0b; color: #000000; padding: 18px 36px; border-radius: 16px; font-weight: 800; text-decoration: none; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Rezervasyonlarımı Gör</a>
    </div>
  `;
  const text = `Tebrikler ${booking.user.name}! ${booking.class.name} dersi için rezervasyonun onaylandı. Tarih: ${booking.date} Saat: ${booking.time}`;

  await sendEmail({
    to: booking.user.email,
    subject: "Rezervasyon Onayı - Gymgym'e 🎟️",
    html: getEmailTemplate(content, title),
    text
  });
}

export async function sendAwardNotificationEmail(email: string, name: string, awardName: string, points: number) {
  const title = "Başarın Tescillendi";
  const content = `
    Tebrikler <strong style="color: #ffffff;">${name}</strong>!<br><br>
    Toplam <strong style="color: #f59e0b;">${points}</strong> puana ulaşarak <strong style="color: #ffffff;">${awardName}</strong> ünvanını kazandın. Azmin diğer sporcularımıza örnek oluyor.<br><br>
    <a href="https://gymgyme.com/dashboard" style="display: inline-block; background-color: #f59e0b; color: #000000; padding: 18px 36px; border-radius: 16px; font-weight: 800; text-decoration: none; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Ödülleri İncele</a>
  `;
  const text = `Tebrikler ${name}! ${points} puana ulaşarak ${awardName} ödülünü kazandın.`;

  await sendEmail({
    to: email,
    subject: "Yeni Ödül Kazandınız! 🎉",
    html: getEmailTemplate(content, title),
    text
  });
}

export async function simulateNotifications(userId: string) {
  const now = new Date();
  const upcomingBookings = await prisma.booking.findMany({
    where: {
      userId,
      status: 'active',
      date: { gte: now.toISOString().split('T')[0] }
    },
    include: { class: true, user: true }
  });

  for (const booking of upcomingBookings) {
    const bookingDate = new Date(`${booking.date}T${booking.time}`);
    const diffHours = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours <= 24 && diffHours > 23.8) {
      await sendBookingReminderEmail(booking, '24h');
    }
    if (diffHours <= 3 && diffHours > 2.8) {
      await sendBookingReminderEmail(booking, '3h');
    }
  }
}

export async function sendCancellationEmail(booking: any, reason: string) {
  const title = "Ders İptal Bilgilendirmesi";
  const content = `
    Sayın <strong style="color: #ffffff;">${booking.user.name}</strong>,<br><br>
    <strong style="color: #ffffff;">${booking.class.name}</strong> dersi için yapmış olduğunuz rezervasyon üzülerek belirtmek isteriz ki iptal edilmiştir.<br><br>
    
    <div style="background: #0a0a0a; border: 1px solid #ef4444; border-radius: 20px; padding: 25px; margin: 20px 0;">
      <p style="color: #ef4444; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 10px 0;">İptal Nedeni</p>
      <p style="color: #ffffff; font-size: 16px; font-weight: 700; margin: 0;">${reason}</p>
    </div>

    ${booking.paymentStatus === 'paid' ? `
    <p style="color: #888888; font-size: 14px; margin-bottom: 20px;">
      Ödemeniz otomatik olarak <strong style="color: #ffffff;">cüzdan bakiyenize iade edilmiştir</strong>.
    </p>
    ` : ''}

    <p style="color: #888888; font-size: 14px;">
      Anlayışınız için teşekkür ederiz. Farklı bir ders seçmek için aşağıdaki butona tıklayabilirsiniz.
    </p>

    <div style="margin-top: 30px; text-align: center;">
      <a href="https://gymgyme.com/classes" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 18px 36px; border-radius: 16px; font-weight: 800; text-decoration: none; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Dersleri Keşfet</a>
    </div>
  `;
  const text = `Merhaba ${booking.user.name}, ${booking.class.name} dersiniz şu nedenle iptal edildi: ${reason}.`;

  await sendEmail({
    to: booking.user.email,
    subject: "Ders İptal Bilgilendirmesi - Gymgym'e 🚫",
    html: getEmailTemplate(content, title),
    text
  });
}

export async function sendWelcomeEmail(email: string, name: string) {
  const title = "GymGym'e Hoş Geldin! 🏋️";
  const content = `
    Harika bir başlangıç yaptın <strong style="color: #ffffff;">${name}</strong>!<br><br>
    Sınırlarını zorlamaya ve potansiyelini keşfetmeye hazır mısın? GymGym ailesine katılarak elit bir performans topluluğunun parçası oldun.<br><br>
    
    <div style="background: #0a0a0a; border: 1px solid #1a1a1a; border-radius: 20px; padding: 25px; margin: 20px 0;">
      <p style="color: #888888; font-size: 14px; margin: 0;">
        Antrenman programını planlamaya hemen başlayabilir, sana en uygun dersi seçebilir ve eğitmenlerimizle tanışabilirsin.
      </p>
    </div>

    <div style="margin-top: 30px; text-align: center;">
      <a href="https://gymgyme.com/classes" style="display: inline-block; background-color: #f59e0b; color: #000000; padding: 18px 36px; border-radius: 16px; font-weight: 800; text-decoration: none; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Dersleri Keşfet</a>
    </div>

    <p style="color: #444444; font-size: 12px; margin-top: 40px; font-style: italic;">
      "Disiplin, ne istediğinle, neyi en çok istediğin arasındaki köprüdür."
    </p>
  `;
  const text = `Hoş geldin ${name}! GymGym'e katıldığın için mutluyuz. Dersleri keşfetmek için: https://gymgyme.com/classes`;

  await sendEmail({
    to: email,
    subject: "GymGym'e Hoş Geldin! 🏋️",
    html: getEmailTemplate(content, title),
    text
  });
}

export function getLoginMessage(nearestBooking: any) {
  if (!nearestBooking) return null;
  const bookingDate = new Date(`${nearestBooking.date}T${nearestBooking.time}`);
  const now = new Date();
  const diffHours = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (diffHours <= 48 && diffHours > 0) return "Yaklaşan bir antrenmanın var!";
  return null;
}
