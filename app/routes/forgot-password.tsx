import { useState } from "react";
import { Form, Link, useActionData, useNavigation, redirect } from "react-router";
import { motion } from "framer-motion";
import { prisma } from "~/lib/db.server";
import { sendPasswordResetEmail } from "~/lib/notifications.server";
import type { Route } from "./+types/forgot-password";

export const meta: Route.MetaFunction = () => {
  return [{ title: "Şifremi Unuttum | Gymgym'e" }];
};

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = formData.get("email") as string;

  if (!email) return { error: "Lütfen email adresinizi girin." };

  const user = await prisma.user.findUnique({ where: { email } });
  
  // Güvenlik için kullanıcı yoksa da "kod gönderildi" diyebiliriz ama bu sistemde kullanıcıyı bilgilendirmek istiyoruz.
  if (!user) return { error: "Bu email adresine kayıtlı kullanıcı bulunamadı." };

  // Rate Limiting: 1 dakika içinde tekrar kod istenemez
  if (user.otpCreatedAt && (Date.now() - user.otpCreatedAt.getTime() < 60000)) {
    return { error: "Lütfen yeni bir kod istemeden önce 1 dakika bekleyin." };
  }

  // 6 haneli kod oluştur
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 dakika

  await prisma.user.update({
    where: { id: user.id },
    data: { otpCode, otpExpires, otpCreatedAt: new Date() }
  });

  await sendPasswordResetEmail(user.email, user.name, otpCode);

  return redirect(`/verify-code?email=${encodeURIComponent(email)}`);
}

export default function ForgotPassword() {
  const actionData = useActionData() as { error?: string } | undefined;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div className="min-h-screen flex items-center justify-center px-6 -mt-20 relative">
      {/* Cinematic Blur Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img 
          src="/images/hero-bg.png" 
          alt="Gym Background" 
          className="w-full h-full object-cover opacity-20 blur-md scale-110"
        />
        <div className="absolute inset-0 bg-zinc-950/60" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-12">
          <Link to="/" className="text-4xl font-black tracking-tighter mb-4 inline-block">Gymgym'e</Link>
          <h1 className="text-2xl font-black tracking-tight text-white">Şifremi Unuttum</h1>
          <p className="text-zinc-500 font-medium mt-2">Doğrulama kodu göndermek için kayıtlı e-posta adresinizi girin.</p>
        </div>

        <div className="glass p-10 rounded-[3rem] border-white/5 relative overflow-hidden shadow-2xl">
          <Form method="post" className="space-y-8">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4 ml-4">E-posta Adresi</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-500">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z"/><path d="M7 12h10"/><path d="m12 7 5 5-5 5"/></svg>
                </span>
                <input 
                  type="email" 
                  name="email" 
                  placeholder="örnek@mail.com"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl pl-14 pr-6 py-5 outline-none focus:border-amber-500/50 focus:ring-4 focus:ring-amber-500/5 transition-all text-sm font-medium"
                  required
                />
              </div>
            </div>

            {actionData?.error && (
              <motion.p 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-red-400 text-[10px] font-black uppercase tracking-widest text-center py-3 bg-red-400/5 rounded-2xl border border-red-400/10"
              >
                {actionData.error}
              </motion.p>
            )}

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="btn-primary w-full flex items-center justify-center gap-3 h-14"
            >
              {isSubmitting ? (
                <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
              ) : (
                'DOĞRULAMA KODU GÖNDER'
              )}
            </button>
          </Form>

          <div className="mt-8 pt-8 border-t border-white/5 text-center">
            <Link to="/login" className="text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-amber-500 transition-colors">
              GERİ DÖN
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
