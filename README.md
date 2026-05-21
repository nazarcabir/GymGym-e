# GymGym-e 🏋️‍♂️

GymGym-e, üyelerin kolayca ders rezervasyonu yapabildiği, adminlerin ise salonu, antrenörleri ve ders programlarını yönetebildiği modern bir spor salonu rezervasyon sistemidir. 

Projeyi geliştirirken performansa ve şık bir arayüze (premium hissettiren dark/light mode vs.) odaklandım. React Router (Remix) mimarisi sayesinde gereksiz sayfa yenilemeleri yok, geçişler çok hızlı.

## 🔥 Özellikler

- **Üye Paneli**: Kullanıcılar yaklaşan dersleri görebilir, tek tıkla rezervasyon yapabilir veya iptal edebilirler.
- **Yönetim Paneli**: Tüm sistemi buradan yönetiyoruz. Antrenör ekleme, yeni ders açma veya sistemi takip etme işlemleri tamamen bu panelde.
- **Güvenli Kimlik Doğrulama**: Session tabanlı güvenli bir auth yapısı kurdum. Şifremi unuttum gibi akışlarda kodlar mail olarak (Resend üzerinden) gidiyor.
- **Dinamik Arayüz**: Tasarımda Tailwind CSS ve Framer Motion kullandım. Animasyonlar ve geçişler daha yumuşak. (Hero section ve dark/light mode geçişleri favorim).
- **Veritabanı Yönetimi**: SQLite ve Prisma ikilisi ile veritabanı işlemleri hem güvenli hem de hızlı bir şekilde gerçekleşiyor.

## 💻 Teknolojiler

- **Framework**: [React Router 7 (Remix)](https://reactrouter.com/)
- **Veritabanı & ORM**: SQLite + Prisma
- **Stil & Animasyon**: Tailwind CSS + Framer Motion
- **E-posta Altyapısı**: Resend
- **Diğer**: Zod (Validasyon), Recharts (Grafikler)

## 🚀 Lokal Kurulum

Projeyi kendi bilgisayarında denemek istersen adımlar çok basit:

1. Repoyu klonla:
```bash
git clone https://github.com/nazarcabir/GymGym-e.git
cd GymGym-e
```

2. Bağımlılıkları yükle:
```bash
npm install
```

3. Çevre değişkenlerini ayarla:
Ana dizinde bir `.env` dosyası zaten varsa veya oluşturarak `SESSION_SECRET`, `RESEND_API_KEY` gibi değerleri doldur.

4. Veritabanını hazırla:
```bash
npx prisma db push
```
Eğer örnek verilerle doldurmak istersen (seed):
```bash
npx prisma db seed
```

5. Projeyi başlat:
```bash
npm run dev
```

Uygulama `http://localhost:5173` adresinde çalışacaktır. 

---
Herhangi bir sorun yaşarsan veya bir fikrin varsa Issue açabilirsin. İyi kodlamalar!
