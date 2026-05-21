import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface CountdownWidgetProps {
  booking: {
    date: string;
    time: string;
    class: {
      name: string;
      duration: number;
      instructor: {
        name: string;
      };
    }
  }
}

export function CountdownWidget({ booking }: CountdownWidgetProps) {
  const [timeLeft, setTimeLeft] = useState<{ d: number, h: number, m: number, s: number } | null>(null);
  const [urgency, setUrgency] = useState<'normal' | 'warning' | 'critical'>('normal');

  useEffect(() => {
    const calculateTime = () => {
      const target = new Date(`${booking.date}T${booking.time}`);
      const now = new Date();
      const diff = target.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft(null);
        return;
      }

      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);
      const s = Math.floor((diff / 1000) % 60);

      setTimeLeft({ d, h, m, s });

      // Urgency states
      const hoursLeft = diff / (1000 * 60 * 60);
      if (hoursLeft <= 3) setUrgency('critical');
      else if (hoursLeft <= 24) setUrgency('warning');
      else setUrgency('normal');
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, [booking.date, booking.time]);

  if (!timeLeft) return null;

  const bgClasses = {
    normal: "border-white/5 bg-white/5",
    warning: "border-orange-500/20 bg-orange-500/5",
    critical: "border-red-500/20 bg-red-500/5 animate-pulse-urgent"
  };

  const textClasses = {
    normal: "text-zinc-400",
    warning: "text-orange-500",
    critical: "text-red-500"
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass p-8 rounded-[2.5rem] border ${bgClasses[urgency]} flex flex-col md:flex-row items-center justify-between gap-8 mb-12 overflow-hidden relative group`}
    >
      <div className="flex items-center gap-6 relative z-10">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl ${urgency === 'normal' ? 'bg-white/5' : urgency === 'warning' ? 'bg-orange-500 text-black' : 'bg-red-500 text-white shadow-lg shadow-red-500/20'}`}>
          {urgency === 'critical' ? '🔥' : '⏰'}
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-1">SIRADAKİ ANTRENMAN</p>
          <h3 className="text-2xl font-black tracking-tight">{booking.class.name}</h3>
          <p className="text-xs font-bold text-zinc-500">{booking.class.instructor.name} ile • {booking.time}</p>
        </div>
      </div>

      <div className="flex gap-4 items-center relative z-10">
        <div className="flex gap-2 font-mono">
          {timeLeft.d > 0 && (
            <div className="text-center">
              <span className="text-3xl font-black">{timeLeft.d}</span>
              <p className="text-[8px] font-black uppercase tracking-widest text-zinc-600 mt-1">GÜN</p>
            </div>
          )}
          {timeLeft.d > 0 && <span className="text-3xl font-black text-zinc-800">:</span>}
          <div className="text-center">
            <span className={`text-3xl font-black ${urgency !== 'normal' ? textClasses[urgency] : ''}`}>{String(timeLeft.h).padStart(2, '0')}</span>
            <p className="text-[8px] font-black uppercase tracking-widest text-zinc-600 mt-1">SAAT</p>
          </div>
          <span className="text-3xl font-black text-zinc-800">:</span>
          <div className="text-center">
            <span className={`text-3xl font-black ${urgency !== 'normal' ? textClasses[urgency] : ''}`}>{String(timeLeft.m).padStart(2, '0')}</span>
            <p className="text-[8px] font-black uppercase tracking-widest text-zinc-600 mt-1">DAK</p>
          </div>
          <span className="text-3xl font-black text-zinc-800">:</span>
          <div className="text-center w-10">
            <span className={`text-3xl font-black ${urgency !== 'normal' ? textClasses[urgency] : ''}`}>{String(timeLeft.s).padStart(2, '0')}</span>
            <p className="text-[8px] font-black uppercase tracking-widest text-zinc-600 mt-1">SN</p>
          </div>
        </div>
      </div>

      {/* Background Decor */}
      <div className={`absolute -right-20 -bottom-20 w-64 h-64 blur-[100px] rounded-full opacity-20 pointer-events-none ${urgency === 'normal' ? 'bg-white' : urgency === 'warning' ? 'bg-orange-500' : 'bg-red-500'}`} />
    </motion.div>
  );
}
