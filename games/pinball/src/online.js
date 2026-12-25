// The world's high scores. Everything still works without them: what can't be sent
// waits on the device for next time, and the last list seen is shown meanwhile.
const HOME = 'https://supernova-pinball.ablackett.workers.dev/api/scores';
const EMPTY = { normal: [], easy: [] };
export const SHOWN = 20;

export class Online {
  /** store: get(key, default) and set(key, value). */
  constructor(store, { url = HOME, fetch = (...a) => globalThis.fetch(...a) } = {}) { Object.assign(this, { store, url, fetch }); this.sending = null; }

  /** The last list seen, straight away. */
  get seen() { return this.store.get('global', EMPTY); }
  list(easy) { return this.seen[easy ? 'easy' : 'normal'] ?? []; }
  /** Would this score be on the list, as far as we know? */
  makes(score, easy) { const l = this.list(easy); return score > 0 && (l.length < SHOWN || score > l.at(-1).score); }

  async call(options = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
    try { return await this.fetch(this.url, { ...options, signal: stop.signal }); } finally { clearTimeout(t); }
  }

  /** Get the newest list. False if it can't be reached. */
  async refresh() {
    try {
      const r = await this.call(); if (!r.ok) return false;
      const d = await r.json(); if (!Array.isArray(d.normal) || !Array.isArray(d.easy)) return false;
      this.store.set('global', { normal: d.normal, easy: d.easy }); return true;
    } catch { return false; }
  }

  /** Put a score in the queue; resolves to its place in the world, or null if that isn't known yet. */
  async submit({ name, score, easy }) {
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.store.set('outbox', [...this.store.get('outbox', []), { id, name, score, easy: !!easy }].slice(-20));
    let ranks = await this.flush();
    if (!(id in ranks)) ranks = await this.flush(); // it joined while another lot was going
    return ranks[id] ?? null;
  }

  /** Send whatever is waiting. One at a time, however often it is called. */
  flush() { return (this.sending ??= this.send().finally(() => { this.sending = null; })); }
  async send() {
    const ranks = {};
    for (const s of this.store.get('outbox', [])) {
      try {
        const r = await this.call({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) });
        if (r.ok) ranks[s.id] = (await r.json()).rank;
        else if (r.status !== 400) break; // busy: keep it for later. 400 will never be taken, so drop it
      } catch { break; }
      this.store.set('outbox', this.store.get('outbox', []).filter((o) => o.id !== s.id));
    }
    return ranks;
  }
}
