import { differenceInHours, differenceInMinutes, isYesterday } from "date-fns";

// Formato de actividad reciente: ahora / hace N minutos / hace N horas /
// ayer / fecha concreta. Se separa de date-fns' formatDistanceToNow
// porque ese genera frases como "hace alrededor de 2 horas" en vez del
// texto exacto pedido para cada nivel.
export function formatProjectActivity(date: Date, now: Date = new Date()): string {
  const minutes = differenceInMinutes(now, date);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;

  const hours = differenceInHours(now, date);
  if (hours < 24) return `hace ${hours} ${hours === 1 ? "hora" : "horas"}`;

  if (isYesterday(date)) return "ayer";

  return date.toLocaleDateString("es", { day: "2-digit", month: "short" });
}
