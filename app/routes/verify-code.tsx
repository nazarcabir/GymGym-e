import { useState } from "react";
import { Form, Link, useActionData, useNavigation, redirect, useSearchParams } from "react-router";
import { motion } from "framer-motion";
import { prisma } from "~/lib/db.server";
import { sendPasswordResetEmail } from "~/lib/notifications.server";
import type { Route } from "./+types/verify-code";

export const meta: Route.MetaFunction = () => {
  return [{ title: "Kod Doğrulama | Gymgym'e" }];
};

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const email = formData.get("email") as string;

  if (intent === "resend") {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { error: "Kullanıcı bulunamadı." };

    // Rate Limiting: 1 dakika
    if (user.otpCreatedAt && (Date.now() - user.otpCreatedAt.getTime() < 60000)) {
      return { error: "Lütfen yeni bir kod istemeden önce 1 dakika bekleyin." };
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { otpCode, otpExpires, otpCreatedAt: new Date() }
    });

    await sendPasswordResetEmail(user.email, user.name, otpCode);
    return { success: "Yeni kod başarıyla gönderildi! 📩" };
  }

  const code = formData.get("code") as string;

  if (!code) return { error: "Lütfen doğrulama kodunu girin." };

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.otpCode !== code) {
    return { error: "Hatalı doğrulama kodu." };
  }

  if (user.otpExpires && user.otpExpires < new Date()) {
    return { error: "Doğrulama kodunun süresi dolmuş." };
  }

  return redirect(`/reset-password?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`);
}

export default function VerifyCode() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const actionData = useActionData() as { error?: string; success?: string } | undefined;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div className="min-h-screen flex items-center justify-center px-6 -mt-20 relative">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img src="/images/hero-bg.png" alt="Gym" className="w-full h-full object-cover opacity-20 blur-md scale-110" />
        <div className="absolute inset-0 bg-zinc-950/60" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <div className="text-center mb-12">
          <Link to="/" className="text-4xl font-black tracking-tighter mb-4 inline-block">Gymgym'e</Link>
          <h1 className="text-2xl font-black tracking-tight text-white">Kodu Doğrula</h1>
          <p className="text-zinc-500 font-medium mt-2">
            <span className="text-amber-500">{email}</span> adresine 6 haneli doğrulama kodu gönderildi. 📩
          </p>
        </div>

        <div className="glass p-10 rounded-[3rem] border-white/5 relative shadow-2xl">
          <Form method="post" className="space-y-8">
            <input type="hidden" name="email" value={email} />
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4 ml-4">Doğrulama Kodu</label>
              <input 
                type="text" 
                name="code" 
                maxLength={6}
                placeholder="000000"
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-5 outline-none focus:border-amber-500/50 focus:ring-4 focus:ring-amber-500/5 transition-all text-2xl font-black tracking-[0.5em] text-center"
                required
              />
            </div>

            {actionData?.error && (
              <motion.p initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-red-400 text-[10px] font-black uppercase tracking-widest text-center py-3 bg-red-400/5 rounded-2xl border border-red-400/10">
                {actionData.error}
              </motion.p>
            )}

            {actionData?.success && (
              <motion.p initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-emerald-400 text-[10px] font-black uppercase tracking-widest text-center py-3 bg-emerald-400/5 rounded-2xl border border-emerald-400/10">
                {actionData.success}
              </motion.p>
            )}

            <button type="submit" name="intent" value="verify" disabled={isSubmitting} className="btn-primary w-full flex items-center justify-center gap-3 h-14 uppercase tracking-widest">
              {isSubmitting && navigation.formData?.get("intent") === "verify" ? (
                <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
              ) : (
                'KODU DOĞRULA'
              )}
            </button>
          </Form>

          <div className="mt-8 pt-8 border-t border-white/5 text-center flex flex-col gap-4">
             <p className="text-[10px] text-zinc-500 font-bold">Kod gelmedi mi?</p>
             <Form method="post">
               <input type="hidden" name="email" value={email} />
               <button 
                 type="submit" 
                 name="intent" 
                 value="resend" 
                 disabled={isSubmitting}
                 className="text-xs font-black uppercase tracking-widest text-amber-500 hover:underline cursor-pointer disabled:opacity-50"
               >
                 {isSubmitting && navigation.formData?.get("intent") === "resend" ? "GÖNDERİLİYOR..." : "YENİ KOD GÖNDER"}
               </button>
             </Form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
