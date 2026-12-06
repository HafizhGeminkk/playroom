const BLOCK = ["fuck", "shit", "bitch", "asshole", "cunt", "nigg", "fag", "retard", "whore", "slut", "dick", "pussy", "anjing", "bangsat", "kontol", "memek", "ngentot", "babi", "goblok", "tolol"];
/** "Safe chat": trims, caps length, strips control chars and links, masks blocked words. */
export function cleanChat(raw: string): string {
  let t = raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/https?:\/\/\S+|www\.\S+/gi, "[link removed]").trim().slice(0, 140);
  for (const w of BLOCK) t = t.replace(new RegExp(w.split("").join("[\\W_]*"), "gi"), (m) => "*".repeat(Math.min(m.length, 6)));
  return t;
}
export const cleanName = (raw: string) => cleanChat(raw).replace(/\*/g, "").slice(0, 14).trim() || "Player";
