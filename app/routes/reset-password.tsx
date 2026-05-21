import { useState, useEffect } from "react";
import { Form, Link, useActionData, useNavigation, redirect, useSearchParams } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { prisma } from "~/lib/db.server";
import bcrypt from "bcryptjs";
import PasswordStrength from "~/components/PasswordStrength";
import type { Route } from "./+types/reset-password";

export const meta: Route.MetaFunction = () => {
  return [{ title: "Şifre Sıfırlama | Gymgym'e" }];
};

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = formData.get("email") as string;
  const code = formData.get("code") as string;
  const password = formData.get("password") as string;

  // Güçlü şifre kuralları kontrolü (Backend seviyesinde de yapılmalı)
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{10,}$/;
  if (!passwordRegex.test(password)) {
    return { error: "Şifreniz en az 10 karakter, bir büyük harf, bir rakam ve bir özel karakter içermelidir." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.otpCode !== code) {
    return { error: "Geçersiz işlem isteği." };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      otpCode: null, // Tek kullanımlık kod temizlenir
      otpExpires: null
    }
  });

  return redirect("/login?message=success");
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const code = searchParams.get("code") || "";
  const actionData = useActionData() as { error?: string } | undefined;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);

  const handleCapsLock = (e: React.KeyboardEvent) => {
    setIsCapsLockOn(e.getModifierState("CapsLock"));
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 -mt-20 relative">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img src="/images/hero-bg.png" alt="Gym" className="w-full h-full object-cover opacity-20 blur-md scale-110" />
        <div className="absolute inset-0 bg-zinc-950/60" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <div className="text-center mb-12">
          <Link to="/" className="text-4xl font-black tracking-tighter mb-4 inline-block">Gymgym'e</Link>
          <h1 className="text-2xl font-black tracking-tight text-white">Yeni Şifre Oluştur</h1>
          <p className="text-zinc-500 font-medium mt-2">Lütfen yeni ve güçlü bir şifre belirleyin.</p>
        </div>

        <div className="glass p-10 rounded-[3rem] border-white/5 relative shadow-2xl">
          <Form method="post" className="space-y-6">
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="code" value={code} />
            
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4 ml-4">Yeni Şifre</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  name="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={handleCapsLock}
                  placeholder="••••••••••"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-5 outline-none focus:border-amber-500/50 focus:ring-4 focus:ring-amber-500/5 transition-all text-sm font-medium"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-6 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>

              <AnimatePresence>
                {isCapsLockOn && (
                  <motion.p 
                    initial={{ opacity: 0, x: -10 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    exit={{ opacity: 0 }}
                    className="text-[9px] text-amber-500 font-bold uppercase tracking-widest mt-2 ml-4 flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Caps Lock açık olabilir
                  </motion.p>
                )}
              </AnimatePresence>

              <PasswordStrength password={password} />
            </div>

            {actionData?.error && (
              <motion.p initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-red-400 text-[10px] font-black uppercase tracking-widest text-center py-3 bg-red-400/5 rounded-2xl border border-red-400/10">
                {actionData.error}
              </motion.p>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full h-14 uppercase tracking-widest flex items-center justify-center gap-3">
              {isSubmitting ? (
                <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
              ) : (
                'ŞİFREYİ GÜNCELLE'
              )}
            </button>
          </Form>
        </div>
      </motion.div>
    </div>
  );
}
