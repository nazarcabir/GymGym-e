import { useLoaderData, Form, useNavigation } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireUserId } from "~/lib/auth.server";
import { motion, AnimatePresence } from "framer-motion";

export async function loader({ request }: any) {
  const userId = await requireUserId(request);
  const notifications = (prisma as any).notification ? await (prisma as any).notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  }) : [];
  return { notifications };
}

export async function action({ request }: any) {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "markRead") {
    const notificationId = formData.get("notificationId") as string;
    await (prisma as any).notification.update({
      where: { id: notificationId, userId },
      data: { read: true }
    });
  }

  if (intent === "markAllRead") {
    await (prisma as any).notification.updateMany({
      where: { userId, read: false },
      data: { read: true }
    });
  }

  return { success: true };
}

export default function NotificationsPage() {
  const { notifications } = useLoaderData<typeof loader>();
  const navigation = useNavigation();

  return (
    <div className="max-w-4xl mx-auto px-6 py-20">
      <header className="mb-16 flex items-end justify-between">
        <div>
          <h1 className="text-5xl font-black tracking-tighter italic uppercase">Bildirimlerim</h1>
          <p className="text-text-secondary mt-2 font-medium">Sizin için önemli olan tüm güncellemeler.</p>
        </div>
        {notifications.some((n: any) => !n.read) && (
          <Form method="post">
            <input type="hidden" name="intent" value="markAllRead" />
            <button type="submit" className="text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-amber-500 transition-colors">TÜMÜNÜ OKUNDU İŞARETLE</button>
          </Form>
        )}
      </header>

      <div className="grid gap-6">
        <AnimatePresence mode="popLayout">
          {notifications.map((n: any, idx: number) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`glass-card p-10 border relative group ${!n.read ? 'border-amber-500/30 bg-amber-500/5' : 'border-border-base bg-bg-secondary/20'}`}
            >
              <div className="flex items-start gap-8">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0 ${n.type === 'CANCELLED' ? 'bg-red-500/10 text-red-500' :
                    n.type === 'TIME_CHANGED' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-amber-500/10 text-amber-500'
                  }`}>
                  {n.type === 'CANCELLED' ? '🚫' : n.type === 'TIME_CHANGED' ? '🕒' : '✨'}
                </div>
                <div className="flex-grow">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-text-muted">{n.type === 'CANCELLED' ? 'İPTAL BİLDİRİMİ' : n.type === 'TIME_CHANGED' ? 'SAAT GÜNCELLEMESİ' : 'DUYURU'}</span>
                    <span className="text-[10px] font-medium text-text-muted">{new Date(n.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <h3 className="text-2xl font-black text-text-primary mb-4 leading-tight">{n.title}</h3>
                  <p className="text-text-secondary font-medium leading-relaxed mb-6">{n.message}</p>

                  {n.cancelReason && (
                    <div className="bg-red-500/5 p-4 rounded-2xl border border-red-500/10 mb-6">
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">İptal Nedeni</p>
                      <p className="text-sm text-red-400/80 italic">"{n.cancelReason}"</p>
                    </div>
                  )}

                  {!n.read && (
                    <Form method="post">
                      <input type="hidden" name="notificationId" value={n.id} />
                      <input type="hidden" name="intent" value="markRead" />
                      <button type="submit" className="px-6 py-2 rounded-full border border-amber-500/30 text-[10px] font-black text-amber-500 uppercase tracking-widest hover:bg-amber-500 hover:text-black transition-all">OKUNDU İŞARETLE</button>
                    </Form>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {notifications.length === 0 && (
          <div className="py-32 text-center glass rounded-[3rem] border-dashed border-border-base opacity-40">
            <div className="text-6xl mb-8 grayscale opacity-20">📭</div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-text-muted">Henüz bildiriminiz bulunmuyor</p>
          </div>
        )}
      </div>
    </div>
  );
}
