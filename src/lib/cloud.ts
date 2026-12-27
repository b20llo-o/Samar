"use client";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { create } from "zustand";
import { pickData, useStore, uid, type Data } from "./store";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supa: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const useAuth = create<{ user: User | null; ready: boolean; mod: boolean; sync: "off" | "idle" | "saving" | "error"; at?: number }>(() => ({ user: null, ready: !supa, mod: !supa, sync: "off" }));
/** من دون خادم يعمل المجتمع محليًا على هذا الجهاز بالواجهة نفسها، فلا تتغير الصفحات عند ربطه. */
export const LOCAL_ID = "local";
export const myId = () => useAuth.getState().user?.id ?? (supa ? "" : LOCAL_ID);
export const useCanPost = () => useAuth((s) => !supa || !!s.user);
export const CREATIVE = ["character", "mix", "room", "design", "sound", "motion", "ui", "scene"];
const box = <T,>(k: string) => ({ all: (): T[] => { try { return JSON.parse(localStorage.getItem(k) ?? "[]") as T[]; } catch { return []; } }, put: (v: T[]) => localStorage.setItem(k, JSON.stringify(v)) });
const litems = box<Shared>("samar-items"), lmember = box<string>("samar-memberships");
export const accessToken = async () => (supa ? (await supa.auth.getSession()).data.session?.access_token : undefined);

/** دمج أول دخول: لا يضيع شيء من الجهاز ولا من الحساب. */
export function mergeData(local: Data, remote: Partial<Data>): Partial<Data> {
  const out: Record<string, unknown> = { ...remote };
  for (const [k, v] of Object.entries(local)) {
    const r = (remote as Record<string, unknown>)[k];
    if (Array.isArray(v)) { const a = (r as unknown[] | undefined) ?? [], ids = new Set(a.map((x) => (typeof x === "object" && x ? (x as { id: string }).id : x))); out[k] = [...a, ...v.filter((x) => !ids.has(typeof x === "object" && x ? (x as { id: string }).id : x))]; }
    else if (r === undefined) out[k] = v;
  }
  return out as Partial<Data>;
}
let timer: ReturnType<typeof setTimeout>, applying = false, started = false;
export function startCloud() {
  if (!supa || started) return; started = true; const db = supa;
  const push = async () => { const u = useAuth.getState().user; if (!u) return; useAuth.setState({ sync: "saving" }); const at = new Date().toISOString(), { error } = await db.from("user_state").upsert({ user_id: u.id, data: pickData(useStore.getState()), updated_at: at }); useAuth.setState(error ? { sync: "error" } : { sync: "idle", at: Date.now() }); if (!error) localStorage.setItem(`samar-sync-${u.id}`, at); };
  const pull = async (u: User) => {
    const { data, error } = await db.from("user_state").select("data,updated_at").eq("user_id", u.id).maybeSingle(); if (error) return useAuth.setState({ sync: "error" });
    const seen = localStorage.getItem(`samar-sync-${u.id}`);
    if (data && (!seen || Date.parse(data.updated_at) > Date.parse(seen))) { applying = true; useStore.setState(seen ? (data.data as Partial<Data>) : mergeData(pickData(useStore.getState()), data.data as Partial<Data>)); applying = false; localStorage.setItem(`samar-sync-${u.id}`, data.updated_at); if (!seen) await push(); } else if (!data) await push(); useAuth.setState({ sync: "idle" });
  };
  db.auth.onAuthStateChange((_e, s) => { const prev = useAuth.getState().user?.id; useAuth.setState({ user: s?.user ?? null, ready: true, ...(s ? {} : { mod: false, sync: "off" }) }); if (s && s.user.id !== prev) setTimeout(() => { void pull(s.user); void db.rpc("is_moderator").then((r) => useAuth.setState({ mod: !!r.data })); }, 0); });
  useStore.subscribe(() => { if (applying || !useAuth.getState().user) return; clearTimeout(timer); timer = setTimeout(push, 4000); });
  document.addEventListener("visibilitychange", () => { const u = useAuth.getState().user; if (!document.hidden && u) void pull(u); });
}

export type Shared = { id: string; kind: string; owner: string; owner_name: string; title: string; body: Record<string, unknown>; status: "pending" | "approved" | "rejected"; visibility: "public" | "private"; license: string; lang: string; parent: string | null; created_at: string; code?: string | null };
const COLS = "id,kind,owner,owner_name,title,body,status,visibility,license,lang,parent,created_at";
/** بوابة المجتمع. البحث هنا في PostgreSQL، وتبديله بـ OpenSearch لاحقًا يمس هذه الدالة وحدها. */
export async function listShared(p: { kind?: string | string[]; q?: string; parent?: string; mine?: boolean; status?: string; limit?: number }): Promise<Shared[]> {
  if (!supa) { const q = p.q?.trim().toLowerCase(); return litems.all().filter((x) => (!p.kind || (Array.isArray(p.kind) ? p.kind.includes(x.kind) : x.kind === p.kind)) && (!p.parent || x.parent === p.parent) && (!p.status || x.status === p.status) && (!q || `${x.title} ${JSON.stringify(x.body.text ?? "")}`.toLowerCase().includes(q))).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, p.limit ?? 60); }
  let r = supa.from("shared_items").select(COLS).order("created_at", { ascending: false }).limit(p.limit ?? 60);
  if (p.kind) r = Array.isArray(p.kind) ? r.in("kind", p.kind) : r.eq("kind", p.kind); if (p.parent) r = r.eq("parent", p.parent); if (p.mine) r = r.eq("owner", useAuth.getState().user?.id ?? "00000000-0000-0000-0000-000000000000"); if (p.status) r = r.eq("status", p.status);
  if (p.q?.trim()) r = r.textSearch("search", p.q.trim(), { type: "websearch", config: "simple" });
  const { data, error } = await r; if (error) throw error; return data as Shared[];
}
export async function share(x: { kind: string; title: string; body?: Record<string, unknown>; visibility?: "public" | "private"; license?: string; parent?: string; lang?: string }) {
  if (!supa) { const i: Shared = { id: uid(), kind: x.kind, owner: LOCAL_ID, owner_name: useStore.getState().settings.displayName, title: x.title.slice(0, 160), body: x.body ?? {}, status: CREATIVE.includes(x.kind) ? "pending" : "approved", visibility: x.visibility ?? "public", license: x.license ?? "", lang: x.lang ?? "ar", parent: x.parent ?? null, created_at: new Date().toISOString() }; i.code = i.visibility === "private" ? i.id.replace(/-/g, "").slice(0, 10).toUpperCase() : null; litems.put([...litems.all(), i]); if (!i.parent) lmember.put([...lmember.all(), i.id]); return i; }
  const u = useAuth.getState().user; if (!u) throw new Error("sign_in");
  const { data, error } = await supa.from("shared_items").insert({ kind: x.kind, title: x.title.slice(0, 160), body: x.body ?? {}, visibility: x.visibility ?? "public", license: x.license ?? "", parent: x.parent ?? null, lang: x.lang ?? "ar", owner_name: (useStore.getState().settings.displayName || "").slice(0, 40) }).select(COLS).single(); if (error) throw error; return { ...(data as Shared), code: x.visibility === "private" ? await inviteCode((data as Shared).id) : null };
}
export const inviteCode = async (id: string) => (await supa?.from("shared_items").select("code").eq("id", id).maybeSingle())?.data?.code as string | null | undefined;
export const unshare = async (id: string) => { if (!supa) litems.put(litems.all().filter((x) => x.id !== id && x.parent !== id)); else { const { error } = await supa.from("shared_items").delete().eq("id", id); if (error) throw error; } };
export const setStatus = async (id: string, status: "approved" | "rejected") => { if (!supa) litems.put(litems.all().map((x) => (x.id === id ? { ...x, status } : x))); else { const { error } = await supa.from("shared_items").update({ status }).eq("id", id); if (error) throw error; } };
export const report = async (item: string, reason: string) => { if (supa) { const { error } = await supa.from("reports").insert({ item, reason: reason.slice(0, 500) }); if (error) throw error; } };
export const joinItem = async (item: string) => { if (!supa) lmember.put([...new Set([...lmember.all(), item])]); else { const { error } = await supa.from("memberships").upsert({ item }, { onConflict: "item,user_id", ignoreDuplicates: true }); if (error) throw error; } };
export const leaveItem = async (item: string) => { if (!supa) lmember.put(lmember.all().filter((x) => x !== item)); else { const { error } = await supa.from("memberships").delete().eq("item", item).eq("user_id", useAuth.getState().user!.id); if (error) throw error; } };
export const joinCode = async (code: string) => { if (!supa) { const i = litems.all().find((x) => x.code === code.trim().toUpperCase()); if (i) await joinItem(i.id); return i?.id ?? null; } const { data, error } = await supa.rpc("join_by_code", { c: code.trim().toUpperCase() }); if (error) throw error; return data as string | null; };
export const members = async (item: string) => { if (!supa) return lmember.all().includes(item) ? [LOCAL_ID] : []; const { data } = await supa.from("memberships").select("user_id").eq("item", item).limit(500); return (data ?? []).map((x) => x.user_id as string); };
export const getItem = async (id: string) => (supa ? ((await supa.from("shared_items").select(COLS).eq("id", id).maybeSingle()).data as Shared | null) : litems.all().find((x) => x.id === id) ?? null);
export const myMemberships = async () => { if (!supa) return lmember.all(); if (!useAuth.getState().user) return []; const { data } = await supa.from("memberships").select("item").eq("user_id", useAuth.getState().user!.id); return (data ?? []).map((x) => x.item as string); };

/** طبقة الاتصال المباشر. تعمل عبر Supabase Realtime، ومن دونه بين نوافذ الجهاز نفسه. */
export type Peer = { id: string; name: string; spec?: unknown; state: string; subject?: string; since: number; joined: number };
export type Room = { me: string; send: (type: string, data: unknown, to?: string) => void; update: (p: Partial<Peer>) => void; leave: () => void; local: boolean };
export function joinRoom(id: string, me: Omit<Peer, "id" | "joined">, on: { peers: (p: Peer[]) => void; msg: (type: string, data: unknown, from: string) => void; error?: () => void }): Room {
  let self: Peer = { ...me, id: uid(), joined: Date.now() }; const user = useAuth.getState().user;
  if (supa && user) {
    const db = supa, ch = db.channel(`room:${id}`, { config: { private: true, presence: { key: self.id }, broadcast: { self: false } } });
    ch.on("presence", { event: "sync" }, () => on.peers(Object.values(ch.presenceState<Peer>()).flatMap((x) => x.slice(0, 1)).sort((a, b) => a.joined - b.joined))).on("broadcast", { event: "m" }, ({ payload: p }) => { if (!p.to || p.to === self.id) on.msg(p.type, p.data, p.from); }).subscribe((s) => { if (s === "SUBSCRIBED") void ch.track(self); if (s === "CHANNEL_ERROR") on.error?.(); });
    return { me: self.id, local: false, send: (type, data, to) => void ch.send({ type: "broadcast", event: "m", payload: { type, data, to, from: self.id } }), update: (p) => { self = { ...self, ...p }; void ch.track(self); }, leave: () => void db.removeChannel(ch) };
  }
  const bc = new BroadcastChannel(`samar-room-${id}`), seen = new Map<string, { p: Peer; t: number }>();
  const emit = () => { const n = Date.now(); seen.forEach((v, k) => { if (n - v.t > 5000) seen.delete(k); }); on.peers([self, ...[...seen.values()].map((v) => v.p)].sort((a, b) => a.joined - b.joined)); };
  let dead = false; const beat = () => { if (dead) return; bc.postMessage({ k: "hi", p: self }); emit(); };
  bc.onmessage = ({ data: d }) => { if (d.k === "hi") { const fresh = !seen.has(d.p.id); seen.set(d.p.id, { p: d.p, t: Date.now() }); emit(); if (fresh) beat(); } else if (d.k === "bye") { seen.delete(d.id); emit(); } else if (d.k === "m" && (!d.to || d.to === self.id)) on.msg(d.type, d.data, d.from); };
  const i = setInterval(beat, 1800); setTimeout(beat, 0);
  return { me: self.id, local: true, send: (type, data, to) => void (!dead && bc.postMessage({ k: "m", type, data, to, from: self.id })), update: (p) => { self = { ...self, ...p }; beat(); }, leave: () => { if (dead) return; dead = true; clearInterval(i); bc.postMessage({ k: "bye", id: self.id }); bc.close(); } };
}
/** صوت مباشر بين المشاركين (WebRTC)، والإشارات تمر عبر الغرفة نفسها. */
export class Voice {
  private pcs = new Map<string, RTCPeerConnection>(); private els = new Map<string, HTMLAudioElement>(); private wait = new Map<string, RTCIceCandidateInit[]>(); stream?: MediaStream;
  constructor(private room: Room) {}
  async start() { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); this.room.send("voice", { t: "hi" }); }
  mute(m: boolean) { this.stream?.getAudioTracks().forEach((t) => { t.enabled = !m; }); }
  private pc(id: string) {
    let p = this.pcs.get(id); if (p) return p; p = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] }); this.pcs.set(id, p); this.stream?.getTracks().forEach((t) => p!.addTrack(t, this.stream!));
    p.onicecandidate = (e) => { if (e.candidate) this.room.send("voice", { t: "ice", c: e.candidate.toJSON() }, id); }; p.ontrack = (e) => { const a = this.els.get(id) ?? new Audio(); a.srcObject = e.streams[0]; this.els.set(id, a); void a.play().catch(() => undefined); }; p.onconnectionstatechange = () => { if (["failed", "closed"].includes(p!.connectionState)) this.drop(id); }; return p;
  }
  drop(id: string) { this.pcs.get(id)?.close(); this.pcs.delete(id); this.els.get(id)?.pause(); this.els.delete(id); }
  async signal(from: string, d: { t: string; s?: RTCSessionDescriptionInit; c?: RTCIceCandidateInit }) {
    if (!this.stream) return; const flush = async (p: RTCPeerConnection) => { for (const c of this.wait.get(from) ?? []) await p.addIceCandidate(c); this.wait.delete(from); };
    if (d.t === "hi") { const p = this.pc(from); await p.setLocalDescription(await p.createOffer()); this.room.send("voice", { t: "offer", s: p.localDescription }, from); }
    else if (d.t === "offer" && d.s) { const p = this.pc(from); await p.setRemoteDescription(d.s); await flush(p); await p.setLocalDescription(await p.createAnswer()); this.room.send("voice", { t: "answer", s: p.localDescription }, from); }
    else if (d.t === "answer" && d.s) { const p = this.pc(from); await p.setRemoteDescription(d.s); await flush(p); } else if (d.t === "ice" && d.c) { const p = this.pcs.get(from); if (p?.remoteDescription) await p.addIceCandidate(d.c); else this.wait.set(from, [...(this.wait.get(from) ?? []), d.c]); } else if (d.t === "bye") this.drop(from);
  }
  stop() { this.room.send("voice", { t: "bye" }); [...this.pcs.keys()].forEach((k) => this.drop(k)); this.stream?.getTracks().forEach((t) => t.stop()); this.stream = undefined; }
}

export type Mail = { id: string; sender: string; sender_name: string; recipient: string; kind: "text" | "gift"; body: string; read_at: string | null; created_at: string };
export const listMail = async (): Promise<Mail[]> => { if (!supa || !useAuth.getState().user) return []; const { data, error } = await supa.from("messages").select("*").order("created_at", { ascending: false }).limit(200); if (error) throw error; return data as Mail[]; };
export const sendMail = async (recipient: string, kind: "text" | "gift", body: string) => { if (!supa) throw new Error("sign_in"); const { error } = await supa.from("messages").insert({ recipient, kind, body: body.slice(0, 2000), sender_name: useStore.getState().settings.displayName.slice(0, 40) }); if (error) throw error; };
export const readMail = async (id: string) => { await supa?.from("messages").update({ read_at: new Date().toISOString() }).eq("id", id); };
export const blockUser = async (blocked: string) => { if (supa) { const { error } = await supa.from("blocks").insert({ blocked }); if (error && error.code !== "23505") throw error; } };
/** دخول بلا كلمة مرور: رابط يصل بالبريد. */
export const signIn = async (email: string, back: string) => { if (!supa) throw new Error("off"); const { error } = await supa.auth.signInWithOtp({ email, options: { emailRedirectTo: back } }); if (error) throw error; };
export const signOut = async () => { await supa?.auth.signOut(); };
export const deleteAccount = async () => { if (!supa) return; const { error } = await supa.rpc("delete_account"); if (error) throw error; await supa.auth.signOut({ scope: "local" }); };
