import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem('dashboard-theme') === 'night'; } catch { return false; }
  });
  useEffect(() => {
    document.body.classList.toggle('dashboard-night', night);
    try { localStorage.setItem('dashboard-theme', night ? 'night' : 'day'); } catch { /* Sigue disponible durante la sesión. */ }
    return () => document.body.classList.remove('dashboard-night');
  }, [night]);
  return <button type="button" onClick={() => setNight(value => !value)} aria-label={night ? 'Activar modo día' : 'Activar modo noche'} title={night ? 'Activar modo día' : 'Activar modo noche'} className="rounded-xl p-2 text-muted hover:bg-slate-100">{night ? <Sun size={19} /> : <Moon size={19} />}</button>;
}
