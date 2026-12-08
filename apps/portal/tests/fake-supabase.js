/* In-memory stand-in for supabase-js, for testing platform.js without a network. Example data only. */
window.supabase = { createClient() {
  const T = window.__T = window.__T || {}; const subs = [];
  /* Archē is ready for bookings in tests unless a test says otherwise (window.__INTAKE = false or its own config/intake row) */
  if (window.__INTAKE !== false && !(T.config || []).some(r => r.key === "intake")) (T.config = T.config || []).push({ key: "intake", value: { ready: { company: true, bank: true, payments: true, avinode: true } } });
  /* live updates only for the tables in the realtime publication, as in Supabase (supabase/migrations: 0001, 0003 note,
     0004, 0006, 0007, 0008, 0009, 0011, 0017); a test may pass window.__RT to change the list */
  const RT = window.__RT || ["trips","trip_status","leads","prospects","config","profiles","join_requests","region_cards","website_enquiries","owner_prospects","rfqs","academy_progress","academy_records","enquiry_pool","agreements","step_requests","site_events"];
  const get = (r, k) => k.includes("->>") ? String(((r[k.split("->>")[0]] || {})[k.split("->>")[1]]) ?? "") : r[k];
  function q(table) {
    let rows = () => (T[table] = T[table] || []), filt = [], op = "select", payload = null, single = false, conflict = null, ord = null, rng = null;
    const api = {
      select() { return api; }, eq(k, v) { filt.push(r => String(get(r, k)) === String(v)); return api; }, in(k, vs) { filt.push(r => vs.includes(r[k])); return api; }, neq(k, v) { filt.push(r => String(get(r, k)) !== String(v)); return api; }, gte(k, v) { filt.push(r => String(get(r, k)) >= String(v)); return api; },
      order(k, o) { ord = [k, o && o.ascending === false ? -1 : 1]; return api; }, limit() { return api; }, range(a, b) { rng = [a, b]; return api; }, maybeSingle() { single = true; return api; },
      upsert(row, o) { op = "upsert"; payload = row; conflict = (o && o.onConflict || "id").split(","); return api; },
      insert(row) { op = "insert"; payload = row; return api; }, update(row) { op = "update"; payload = row; return api; }, delete() { op = "delete"; return api; },
      then(ok, bad) { try { ok(run()); } catch (e) { (bad || ok)({ error: e }); } }
    };
    function run() {
      if ((window.__MISSING || []).includes(table)) return { data: null, status: 404, error: { code: "PGRST205", message: `Could not find the table 'public.${table}' in the schema cache` } };
      const m = r => filt.every(f => f(r));
      if (op === "select") { let out = rows().filter(m).map(r => JSON.parse(JSON.stringify(r))); if (ord) out.sort((a, b) => (a[ord[0]] > b[ord[0]] ? 1 : -1) * ord[1]); if (rng) out = out.slice(rng[0], rng[1] + 1); return { data: single ? out[0] || null : out, error: null, status: 200 }; }
      if (op === "insert") { rows().push({ id: rows().length + 1, ...payload }); }
      if (op === "upsert") { const i = rows().findIndex(r => conflict.every(c => r[c] === payload[c])); if (i >= 0) rows()[i] = { ...rows()[i], ...payload }; else rows().push(payload); }
      if (op === "update") rows().forEach((r, i) => { if (m(r)) rows()[i] = { ...r, ...payload, data: payload.data ? { ...payload.data } : r.data }; });
      if (op === "delete") T[table] = rows().filter(r => !m(r));
      if (RT.includes(table)) subs.filter(s => s.table === table).forEach(s => setTimeout(s.fn, 0));
      return { data: null, error: null };
    }
    return api;
  }
  const session = { user: { id: window.__UID, email: "test@example.com", user_metadata: { pw_set: true, name: "Example Tester" } }, access_token: "x" };
  return {
    from: q,
    rpc: async (fn, args) => window.__RPC && window.__RPC[fn] ? { data: window.__RPC[fn](args), error: null } : (window.__MISSING_FN || []).includes(fn) ? { data: null, error: { code: "PGRST202", message: "Could not find the function public." + fn } } : { data: false, error: null },
    auth: { getSession: async () => ({ data: { session } }), onAuthStateChange() {}, signOut: async () => {} },
    channel() { const c = { on(_e, f, fn) { subs.push({ table: f.table, fn }); return c; }, subscribe() { return c; } }; return c; },
    storage: { from() { const F = () => { try { return JSON.parse(localStorage.getItem("__files") || "{}"); } catch (e) { return {}; } }, put = o => localStorage.setItem("__files", JSON.stringify(o));
      return { upload: async (path, blob) => { if (window.__UPLOAD_FAIL) return { error: { message: "storage unavailable" } }; const f = F(); if (!window.__UPLOAD_LOST) f[path] = (blob && blob.size) || 1; put(f); return { error: null }; },
        list: async (folder, o = {}) => ({ data: Object.keys(F()).filter(k => k.slice(0, k.lastIndexOf("/")) === folder && (!o.search || k.slice(k.lastIndexOf("/") + 1).includes(o.search))).map(k => ({ name: k.slice(k.lastIndexOf("/") + 1), metadata: { size: F()[k] } })), error: null }),
        createSignedUrl: async id => ({ data: { signedUrl: "data:text/plain,file" } }), remove: async ids => { const f = F(); (ids || []).forEach(i => delete f[i]); put(f); return {}; } }; } }
  };
} };
