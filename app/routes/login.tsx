import { useState, useEffect } from "react";
import { Form, Link, useActionData, useNavigation, useSearchParams } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { prisma } from "~/lib/db.server";
import { createUserSession, userStorage, adminStorage } from "~/lib/auth.server";
import bcrypt from "bcryptjs";
import { redirect } from "react-router";
import PasswordStrength from "~/components/PasswordStrength";
import type { Route } from "./+types/login";

export const meta: Route.MetaFunction = () => {
  return [{ title: "Giriş Yap | Gymgym'e" }];
};

export async function loader({ request }: Route.LoaderArgs) {
  // GÜVENLİK (USER-CONTROLLED LOGIN & SESSION CLEANUP ON LOAD):
  // Kullanıcı giriş sayfasına geldiğinde otomatik yönlendirme yapma.
  // Tarayıcıdaki tüm eski oturumları temizleyerek 'hayalet girişleri' engelle.
  const userSession = await userStorage.getSession(request.headers.get("Cookie"));
  const adminSession = await adminStorage.getSession(request.headers.get("Cookie"));

  const headers = new Headers();
  headers.append("Set-Cookie", await userStorage.destroySession(userSession));
  headers.append("Set-Cookie", await adminStorage.destroySession(adminSession));

  return new Response(null, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const email = formData.get("email") as string;
  const name = formData.get("name") as string;
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirectTo") as string) || "/dashboard";

  if (intent === "register") {
    if (!name || !email || !password) return { error: "Lütfen tüm alanları doldurun." };

    // Şifre gücü kontrolü
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{10,}$/;
    if (!passwordRegex.test(password)) {
      return { error: "Şifreniz en az 10 karakter, bir büyük harf, bir rakam ve bir özel karakter içermelidir." };
    }

    // GÜVENLİK: Kayıt formundan gelen rolü yoksay, her zaman USER olarak kaydet.
    // Admin yetkisi sadece veritabanından manuel olarak atanabilir.
    const role = "USER";

    let user = await prisma.user.findUnique({ where: { email } });
    if (user) return { error: "Bu email adresi zaten kullanımda." };

    const hashedPassword = await bcrypt.hash(password, 10);
    user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role }
    });

    // Kayıt sonrası hoşgeldin maili gönder (Sessiz hata yönetimi)
    try {
      const { sendWelcomeEmail } = await import("~/lib/notifications.server");
      await sendWelcomeEmail(user.email, user.name);
    } catch (e) {
      console.error("❌ [WELCOME EMAIL FAILED]", e);
    }

    return createUserSession(user.id, redirectTo, user.role);
  }

  if (intent === "login") {
    if (!email || !password) return { error: "Lütfen email ve şifrenizi girin." };

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { error: "Kullanıcı bulunamadı." };

    if (!user.password) {
      return { error: "Lütfen önce şifrenizi sıfırlayın (Şifresiz hesap)." };
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) return { error: "Hatalı şifre." };

    // Formdan gelen rolü al, yoksa DB'deki rolü kullan
    const selectedRole = formData.get("role") as string;

    // Eğer kullanıcı ADMIN değilse ama ADMIN girişi yapmaya çalışıyorsa engelle
    if (selectedRole === "ADMIN" && user.role !== "ADMIN") {
      return { error: "Yönetici girişi için yetkiniz bulunmuyor." };
    }

    const loginRole = selectedRole || user.role;

    // Güvenlik: Kullanıcı rolü ile gitmek istediği sayfa çakışıyorsa düzelt
    let finalRedirect = redirectTo;
    if (loginRole === "ADMIN" && (redirectTo === "/dashboard" || redirectTo.startsWith("/dashboard/"))) {
      finalRedirect = "/admin";
    } else if (loginRole === "USER" && (redirectTo === "/admin" || redirectTo.startsWith("/admin/"))) {
      finalRedirect = "/dashboard";
    }

    // Eğer redirectTo hala default ise ve rolü ADMIN ise admin panele gönder
    if (finalRedirect === "/dashboard" && loginRole === "ADMIN") {
      finalRedirect = "/admin";
    }

    return createUserSession(user.id, finalRedirect, loginRole);
  }

  return { error: "Geçersiz işlem." };
}

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const actionData = useActionData() as { error?: string } | undefined;
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/dashboard";
  const message = searchParams.get("message");
  const isSubmitting = navigation.state === "submitting";

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);

  const handleCapsLock = (e: React.KeyboardEvent) => {
    setIsCapsLockOn(e.getModifierState("CapsLock"));
  };

  // Güçlü Autofill Önleyici: Sayfa yüklendiğinde veya yenilendiğinde formları zorla temizle
  useEffect(() => {
    setPassword("");
    const emailInput = document.querySelector('input[name="email"]') as HTMLInputElement;
    const nameInput = document.querySelector('input[name="name"]') as HTMLInputElement;
    if (emailInput) emailInput.value = "";
    if (nameInput) nameInput.value = "";

    // Tarayıcıların sonradan doldurmasını engellemek için gecikmeli temizleme
    const timeout = setTimeout(() => {
      if (emailInput) emailInput.value = "";
      setPassword("");
    }, 100);
    return () => clearTimeout(timeout);
  }, [isLogin]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden bg-black">
      {/* Cinematic Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070&auto=format&fit=crop" 
          alt="Gym Background" 
          className="w-full h-full object-cover opacity-40 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black via-black/40 to-black" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-transparent to-black opacity-60" />
      </div>

      {/* Decorative Watermark */}
      <div className="absolute top-1/2 left-10 -translate-y-1/2 text-[25rem] font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter leading-none hidden lg:block">
        GG
      </div>
      <div className="absolute bottom-10 right-10 text-[15rem] font-black text-amber-500/[0.02] select-none pointer-events-none italic tracking-tighter leading-none hidden lg:block">
        GYM
      </div>

      {/* Animated Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 blur-[150px] rounded-full animate-pulse" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-20 flex flex-col items-center relative group">
          {/* Decorative Logo Watermark - Subtle & Blurred */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-9xl font-black text-white/[0.06] select-none pointer-events-none italic tracking-tighter blur-[2px] transition-transform duration-1000 group-hover:scale-110">
            GG
          </div>
          
          <Link to="/" className="relative z-10 block hover:opacity-80 transition-opacity">
            <h1 className="text-6xl font-black tracking-tighter mb-4 italic uppercase">
              Gym<span className="text-amber-500">gym'e</span>
            </h1>
            
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-4 w-64">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
                <p className="text-zinc-500 font-black text-[8px] uppercase tracking-[0.4em] whitespace-nowrap">ELITE PERFORMANCE CLUB</p>
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-amber-500/40 to-transparent" />
              </div>
              <div className="text-amber-500/30 text-xl tracking-[0.5em] font-light leading-none -mt-2">···</div>
            </div>
          </Link>
        </div>

        <AnimatePresence>
          {message === "success" && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-500 text-xs font-bold text-center uppercase tracking-widest"
            >
              🎉 Şifreniz başarıyla güncellendi
            </motion.div>
          )}
        </AnimatePresence>

        <div className="glass backdrop-blur-3xl p-10 rounded-[3rem] border border-white/10 relative overflow-hidden shadow-2xl">
          {/* Top Accent Stripe */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
          
          {/* Internal Glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 blur-3xl rounded-full" />
          {/* Form Tabs */}
          <div className="flex bg-black/20 p-1.5 rounded-2xl mb-10">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isLogin ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'text-zinc-500 hover:text-white'}`}
            >
              Giriş Yap
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${!isLogin ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'text-zinc-500 hover:text-white'}`}
            >
              Kayıt Ol
            </button>
          </div>

          <Form method="post" className="space-y-6" autoComplete="off">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <input type="hidden" name="intent" value={isLogin ? "login" : "register"} />

            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2 ml-4">Ad Soyad</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Doruk Yalcın"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-amber-500/50 transition-colors text-sm"
                    required={!isLogin}
                    autoComplete="new-password"
                    id={`name-${Math.random()}`}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2 ml-4">Giriş Rolü / Hesap Türü</label>
                  <select
                    name="role"
                    defaultValue={searchParams.get("role") || "USER"}
                    className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-amber-500/50 transition-colors text-sm appearance-none cursor-pointer mb-6"
                  >
                    <option value="USER" className="bg-zinc-900">Standart Kullanıcı</option>
                    <option value="ADMIN" className="bg-zinc-900">Yönetici (Admin)</option>
                  </select>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2 ml-4">Email Adresi</label>
              <input
                type="email"
                name="email"
                placeholder="doruk@gymgyme.com"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-amber-500/50 transition-colors text-sm"
                required
                autoComplete="new-password"
                id={`email-${Math.random()}`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2 ml-4">
                <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500">Şifre</label>
                {isLogin && (
                  <Link to="/forgot-password" className="text-[9px] font-black uppercase tracking-widest text-amber-500 hover:underline">
                    Şifremi Unuttum?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={handleCapsLock}
                  placeholder="••••••••••"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-amber-500/50 transition-colors text-sm"
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-6 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                  )}
                </button>
              </div>
              <AnimatePresence>
                {isCapsLockOn && (
                  <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="text-[9px] text-amber-500 font-bold uppercase tracking-widest mt-2 ml-4">
                    Caps Lock açık olabilir
                  </motion.p>
                )}
              </AnimatePresence>

              {!isLogin && <PasswordStrength password={password} />}
            </div>

            {actionData?.error && (
              <p className="text-red-400 text-[10px] font-black uppercase tracking-widest text-center py-3 bg-red-400/5 rounded-2xl border border-red-400/10">
                {actionData.error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full flex items-center justify-center gap-3 h-14"
            >
              {isSubmitting ? (
                <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              ) : (
                isLogin ? 'GİRİŞ YAP' : 'KAYIT OL'
              )}
            </button>
          </Form>
        </div>

        {/* Empty space after login card */}
      </motion.div>
    </div>
  );
}
