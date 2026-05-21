import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface PasswordStrengthProps {
  password: string;
}

export default function PasswordStrength({ password }: PasswordStrengthProps) {
  const [strength, setStrength] = useState(0);
  const [feedback, setFeedback] = useState<string[]>([]);

  useEffect(() => {
    let s = 0;
    const f: string[] = [];

    if (password.length >= 10) {
      s += 1;
    } else {
      f.push("En az 10 karakter olmalı");
    }

    if (/[A-Z]/.test(password)) {
      s += 1;
    } else {
      f.push("En az 1 büyük harf içermeli");
    }

    if (/[a-z]/.test(password)) {
      s += 1;
    } else {
      f.push("En az 1 küçük harf içermeli");
    }

    if (/[0-9]/.test(password)) {
      s += 1;
    } else {
      f.push("En az 1 rakam içermeli");
    }

    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      s += 1;
    } else {
      f.push("En az 1 özel karakter içermeli (!, ?, @ vb.)");
    }

    setStrength(s);
    setFeedback(f);
  }, [password]);

  if (!password) return null;

  const getColor = () => {
    if (strength <= 2) return "bg-red-500";
    if (strength <= 4) return "bg-amber-500";
    return "bg-emerald-500";
  };

  const getLabel = () => {
    if (strength <= 2) return "Zayıf";
    if (strength <= 4) return "Orta";
    return "Güçlü";
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Şifre Gücü: {getLabel()}</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div 
              key={i} 
              className={`w-8 h-1 rounded-full transition-colors ${i <= strength ? getColor() : 'bg-white/5'}`} 
            />
          ))}
        </div>
      </div>
      
      {feedback.length > 0 && (
        <ul className="space-y-1">
          {feedback.map((f, i) => (
            <li key={i} className="text-[9px] text-zinc-500 flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-zinc-700" />
              {f}
            </li>
          ))}
          {feedback.length === 0 && (
            <li className="text-[9px] text-emerald-500 flex items-center gap-2">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
              Tüm kurallar sağlandı
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
