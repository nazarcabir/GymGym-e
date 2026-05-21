export const getReservationConfirmationTemplate = (data: {
  userName: string;
  className: string;
  date: string;
  time: string;
  price: string;
}) => `
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rezervasyon Onayı</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Inter', -apple-system, sans-serif; background-color: #000000; color: #ffffff;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #000000; min-height: 100vh;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <!-- Container -->
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #0a0a0a; border: 1px solid #1a1a1a; border-radius: 48px; overflow: hidden; box-shadow: 0 40px 100px rgba(0,0,0,0.8);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 60px 40px 40px 40px;">
              <div style="font-size: 32px; font-weight: 900; letter-spacing: -2px; color: #ffffff; margin-bottom: 20px;">
                Gym<span style="color: #FF8C00;">gym'e</span>
              </div>
              <div style="width: 40px; h-1; background-color: #FF8C00; height: 4px; border-radius: 2px; margin: 0 auto;"></div>
            </td>
          </tr>

          <!-- Hero Section -->
          <tr>
            <td style="padding: 0 60px 40px 60px; text-align: center;">
              <h1 style="font-size: 42px; font-weight: 900; color: #ffffff; margin: 0 0 10px 0; letter-spacing: -2px; line-height: 1;">ONAYLANDI.</h1>
              <p style="font-size: 14px; color: #FF8C00; font-weight: 800; text-transform: uppercase; letter-spacing: 4px; margin: 0;">Sınırlarını Zorlamaya Hazır Mısın?</p>
            </td>
          </tr>

          <!-- Content Card -->
          <tr>
            <td style="padding: 0 40px 60px 40px;">
              <div style="background-color: #111111; border: 1px solid #222222; border-radius: 32px; padding: 40px;">
                <p style="font-size: 16px; font-weight: 500; color: #888888; margin: 0 0 30px 0;">
                  Merhaba <span style="color: #ffffff; font-weight: 800;">${data.userName}</span>,<br>
                  Harika bir seçim! <strong style="color: #FF8C00;">${data.className}</strong> dersi için rezervasyonun başarıyla oluşturuldu.
                </p>

                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                  <tr>
                    <td style="padding-bottom: 20px;">
                      <p style="font-size: 11px; font-weight: 900; color: #444444; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 8px 0;">TARİH & SAAT</p>
                      <p style="font-size: 18px; font-weight: 800; color: #ffffff; margin: 0;">${data.date} @ ${data.time}</p>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <p style="font-size: 11px; font-weight: 900; color: #444444; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 8px 0;">ÖDEME TUTARI</p>
                      <p style="font-size: 18px; font-weight: 800; color: #FF8C00; margin: 0;">${data.price} TL</p>
                    </td>
                  </tr>
                </table>

                <div style="padding: 24px; background-color: #000000; border: 1px dashed #333333; border-radius: 20px; text-align: center;">
                  <p style="font-size: 13px; color: #666666; margin: 0; line-height: 1.6;">
                    Lütfen antrenman başlangıcından <strong style="color: #ffffff;">15 dakika önce</strong> salonda hazır bulunuz.
                  </p>
                </div>
              </div>

              <!-- Button -->
              <div style="margin-top: 40px; text-align: center;">
                <a href="https://gymgyme.com/dashboard" style="display: inline-block; background-color: #FF8C00; color: #000000; padding: 22px 48px; border-radius: 20px; font-weight: 900; text-decoration: none; font-size: 14px; text-transform: uppercase; letter-spacing: 2px; box-shadow: 0 10px 30px rgba(255, 140, 0, 0.3);">Rezervasyonlarımı Gör</a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 40px; background-color: #050505; border-top: 1px solid #111111;">
              <p style="font-size: 11px; font-weight: 800; color: #222222; text-transform: uppercase; letter-spacing: 2px; margin: 0;">© 2026 Gymgym'e Performance Lab. Maslak, İstanbul.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
