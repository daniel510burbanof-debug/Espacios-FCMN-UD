import { useState, useMemo, useEffect, useCallback } from "react";

// Definimos la estructura de la Reserva
interface Reservation {
  id?: string;
  program: string;
  subject: string;
  teacher: string;
  day: string;
  hour: string;
  room: string;
  created_at?: string;
}

const SUPABASE_URL = "https://wlisbvcqqjlgzfvbnscp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndsaXNidmNxcWpsZ3pmdmJuc2NwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0Njg5MDIsImV4cCI6MjA4ODA0NDkwMn0.66Ly-QcVzj0rM5DyH6o3NDE-jfPSlPgRuJYyTDMlW4g";

const sb = {
  async get(): Promise<Reservation[]> {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?select=*&order=created_at.asc`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error("Error al cargar");
    return res.json();
  },
  async insert(row: Reservation): Promise<Reservation> {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error("Error al guardar");
    const data = await res.json();
    return data[0];
  },
  async del(id: string): Promise<void> {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?id=eq.${id}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error("Error al eliminar");
  }
};

const PROGRAMS: Record<string, { color: string, bg: string, border: string }> = {
  "Química":     { color:"#F472B6", bg:"rgba(244,114,182,0.2)", border:"#F472B6" },
  "Biología":    { color:"#4ADE80", bg:"rgba(74,222,128,0.2)",  border:"#4ADE80" },
  "Física":      { color:"#60A5FA", bg:"rgba(96,165,250,0.2)",  border:"#60A5FA" },
  "Matemáticas": { color:"#FB923C", bg:"rgba(251,146,60,0.2)",  border:"#FB923C" },
};

const ROOMS = ["AUDITORIO","1001","1002 Sala Sis","1003 Sala Sis","1004","1005","1006","1007","1008","1009","1010 Sala Sis","1101","1102 Sala Sis","1103 Sala Sis","1104","1105","1106","1107","1108","1109","1110 Sala Sis","SALA ESP. (PISO 4)"];
const DAYS  = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const HOURS = Array.from({length:10},(_,i)=>`${String(i+6).padStart(2,"0")}:00`);
const EMPTY: Reservation = {program:"",subject:"",teacher:"",day:"Lunes",hour:"",room:""};

const C: Record<string, any> = {
  page:    {minHeight:"100vh",background:"#060818",fontFamily:"sans-serif",color:"#e2e8f0"},
  hdr:     {background:"#0f1629",borderBottom:"1px solid #1e2d4a",padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50},
  addBtn:  {background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"#fff",border:"none",borderRadius:8,padding:"8px 16px",cursor:"pointer"},
  grid:    {background:"#0f1629",borderRadius:12,border:"1px solid #1e2d4a",overflow:"hidden", margin: "20px"},
  cell:    {borderRight:"1px solid #1a2540",borderBottom:"1px solid #1a2540",padding:2,height:54,minWidth:100},
  hourTd:  {background:"#0f1629",color:"#94a3b8",padding:"4px 10px",borderRight:"1px solid #1a2540",textAlign:"center",fontSize:11,width:60}
};

export default function App() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selDay, setSelDay] = useState("Lunes");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Reservation>(EMPTY);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState({msg:"", type:"ok"});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string, type: string = "ok") => {
    setToast({msg, type});
    setTimeout(()=>setToast({msg:"", type:"ok"}), 3000);
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await sb.get();
      setReservations(data);
    } catch {
      showToast("Error de conexión", "err");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const resMap = useMemo(() => {
    const m: Record<string, Reservation> = {};
    reservations.forEach(r => { m[`${r.day}|${r.hour}|${r.room}`] = r; });
    return m;
  }, [reservations]);

  const save = async () => {
    if(!form.program || !form.subject || !form.teacher || !form.hour || !form.room) {
      setErr("Campos incompletos");
      return;
    }
    try {
      setSaving(true);
      const saved = await sb.insert(form);
      setReservations(prev => [...prev, saved]);
      showToast("✓ Guardado");
      setModal(false);
    } catch {
      setErr("Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={C.page}>
      <header style={C.hdr}>
        <div style={{display:"flex", gap:10, alignItems:"center"}}>
          <span style={{fontSize:24}}>🏛️</span>
          <div>
            <div style={{fontWeight:700}}>Gestión Espacios FCMN</div>
            {/* AQUÍ USAMOS LA VARIABLE 'loading' PARA QUE TS NO SE QUEJE */}
            <div style={{fontSize:10, color: loading ? "#f59e0b" : "#4ade80"}}>
              {loading ? "● Sincronizando..." : "● Sistema en línea"}
            </div>
          </div>
        </div>
        
        {/* AQUÍ USAMOS LA VARIABLE 'toast' PARA QUE TS NO SE QUEJE */}
        {toast.msg && (
          <div style={{background: toast.type === "err" ? "#ef4444" : "#10b981", padding: "5px 10px", borderRadius: 5, fontSize: 12}}>
            {toast.msg}
          </div>
        )}

        <button style={C.addBtn} onClick={() => { setForm({...EMPTY, day: selDay}); setModal(true); }}>＋ Nueva Reserva</button>
      </header>

      <div style={{padding: "10px 20px", display: "flex", gap: 5}}>
        {DAYS.map(d => (
          <button key={d} onClick={() => setSelDay(d)} style={{padding: "8px 15px", borderRadius: 8, border: "none", background: selDay === d ? "#6366f1" : "#1e2d4a", color: "white", cursor: "pointer"}}>
            {d}
          </button>
        ))}
      </div>

      <div style={C.grid}>
        <div style={{overflowX: "auto"}}>
          <table style={{borderCollapse: "collapse", width: "100%"}}>
            <thead>
              <tr style={{background: "#060818"}}>
                <th style={C.hourTd}>Hora</th>
                {ROOMS.map(r => <th key={r} style={{padding: 10, fontSize: 10, borderBottom: "1px solid #1a2540"}}>{r}</th>)}
              </tr>
            </thead>
            <tbody>
              {HOURS.map(h => (
                <tr key={h}>
                  <td style={C.hourTd}>{h}</td>
                  {ROOMS.map(r => {
                    const res = resMap[`${selDay}|${h}|${r}`];
                    return (
                      <td key={r} style={C.cell}>
                        {res ? (
                          <div style={{background: PROGRAMS[res.program]?.bg, borderLeft: `3px solid ${PROGRAMS[res.program]?.border}`, padding: 4, height: "100%", borderRadius: 4}}>
                            <div style={{fontSize:9, fontWeight:700}}>{res.subject}</div>
                            <div style={{fontSize:8}}>{res.teacher}</div>
                          </div>
                        ) : (
                          <div style={{color: "#1e2d4a", textAlign: "center", cursor: "pointer"}} onClick={() => { setForm({...EMPTY, day: selDay, hour: h, room: r}); setModal(true); }}>+</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div style={{position:"fixed", inset:0, background:"rgba(0,0,0,0.8)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100}}>
          <div style={{background:"#0f1629", padding:20, borderRadius:12, width:350, border:"1px solid #1e2d4a"}}>
            <h3>Nueva Reserva</h3>
            <select style={{width:"100%", marginBottom:10, padding:8}} value={form.program} onChange={e => setForm({...form, program: e.target.value})}>
              <option value="">Programa...</option>
              {Object.keys(PROGRAMS).map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input style={{width:"100%", marginBottom:10, padding:8}} placeholder="Asignatura" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} />
            <input style={{width:"100%", marginBottom:10, padding:8}} placeholder="Docente" value={form.teacher} onChange={e => setForm({...form, teacher: e.target.value})} />
            {err && <div style={{color: "#f87171", fontSize: 12, marginBottom: 10}}>{err}</div>}
            <div style={{display: "flex", gap: 10}}>
              <button style={{flex:1}} onClick={() => setModal(false)}>Cancelar</button>
              <button style={{flex:1, background:"#6366f1", color:"white", border:"none"}} onClick={save} disabled={saving}>{saving ? "..." : "Guardar"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}