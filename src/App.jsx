import { useState, useEffect, useCallback, useRef } from "react";
import { saveDay, onDataChange } from "./firebase";

const ACTIVITIES = {
  dar: [
    { id: "tareas_casa", label: "Tareas del hogar", icon: "🏠", points: 3, unit: "veces" },
    { id: "cocinar", label: "Cocinar para la familia", icon: "🍳", points: 4, unit: "veces" },
    { id: "trabajo", label: "Horas de trabajo", icon: "💼", points: 5, unit: "horas" },
    { id: "estudio", label: "Horas de estudio", icon: "📚", points: 5, unit: "horas" },
    { id: "aprender_youtube", label: "Aprender (YouTube/cursos)", icon: "🎓", points: 3, unit: "horas" },
    { id: "ejercicio", label: "Ejercicio / deporte", icon: "🏃", points: 3, unit: "veces" },
    { id: "ayudar_otros", label: "Ayudar a alguien", icon: "🤝", points: 4, unit: "veces" },
    { id: "lectura", label: "Lectura productiva", icon: "📖", points: 3, unit: "horas" },
    { id: "proyecto_personal", label: "Proyecto personal", icon: "🔧", points: 4, unit: "horas" },
    { id: "madrugar", label: "Madrugar (antes 8am)", icon: "🌅", points: 2, unit: "veces" },
  ],
  recibir: [
    { id: "redes_sociales", label: "Redes sociales", icon: "📱", points: -2, unit: "horas" },
    { id: "youtube_ocio", label: "YouTube sin propósito", icon: "📺", points: -2, unit: "horas" },
    { id: "videojuegos", label: "Videojuegos", icon: "🎮", points: -1, unit: "horas" },
    { id: "series_peliculas", label: "Series / películas", icon: "🍿", points: -1, unit: "horas" },
    { id: "comida_basura", label: "Comida basura", icon: "🍔", points: -2, unit: "veces" },
    { id: "dormir_tarde", label: "Acostarse tarde (+12am)", icon: "🌙", points: -2, unit: "veces" },
    { id: "quejarse", label: "Quejarse sin actuar", icon: "😤", points: -3, unit: "veces" },
    { id: "procrastinar", label: "Procrastinar tarea importante", icon: "⏰", points: -3, unit: "veces" },
  ],
};

const FAMILY_GOALS = [
  { target: 50, label: "Semana productiva", reward: "🎯 Cena especial" },
  { target: 150, label: "Mes de campeones", reward: "🏆 Actividad juntos" },
  { target: 500, label: "Familia imparable", reward: "🌟 Viaje o experiencia" },
];

const TODAY = new Date().toISOString().split("T")[0];
const ALL_ACTIVITIES = [...ACTIVITIES.dar, ...ACTIVITIES.recibir];

const calcPoints = (allDays, player, date) => {
  const d = allDays[date]?.[player] || {};
  let dar = 0, recibir = 0;
  ALL_ACTIVITIES.forEach((a) => {
    const total = a.points * (d[a.id] || 0);
    if (total > 0) dar += total;
    else recibir += Math.abs(total);
  });
  return { dar, recibir, net: dar - recibir };
};

const BarChart = ({ data, maxVal }) => {
  const max = maxVal || Math.max(...data.map((d) => Math.abs(d.value)), 1);
  return (
    <div className="flex flex-col gap-1">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className="w-16 text-right truncate" title={d.label}>{d.label}</span>
          <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden relative">
            <div
              className={`h-full rounded ${d.value >= 0 ? "bg-emerald-400" : "bg-red-400"}`}
              style={{ width: `${Math.min((Math.abs(d.value) / max) * 100, 100)}%` }}
            />
            <span className="absolute right-1 top-0 h-full flex items-center text-gray-600 font-medium">
              {d.value > 0 ? "+" : ""}{d.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

const WeekChart = ({ days, player }) => {
  const today = new Date();
  const weekData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const { dar, recibir } = calcPoints(days, player, key);
    weekData.push({
      label: ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"][d.getDay()],
      dar, recibir, net: dar - recibir, isToday: i === 0,
    });
  }
  const maxH = Math.max(...weekData.map((d) => Math.max(d.dar, d.recibir)), 1);
  return (
    <div className="flex items-end gap-1 h-32 mt-2">
      {weekData.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
          <div className="flex gap-0.5 items-end h-20 w-full justify-center">
            <div className="w-2.5 bg-emerald-400 rounded-t" style={{ height: `${(d.dar / maxH) * 100}%`, minHeight: d.dar ? 4 : 0 }} />
            <div className="w-2.5 bg-red-400 rounded-t" style={{ height: `${(d.recibir / maxH) * 100}%`, minHeight: d.recibir ? 4 : 0 }} />
          </div>
          <span className={`text-xs font-medium ${d.net > 0 ? "text-emerald-600" : d.net < 0 ? "text-red-500" : "text-gray-400"}`}>
            {d.net > 0 ? "+" : ""}{d.net || "·"}
          </span>
          <span className={`text-xs ${d.isToday ? "font-bold text-blue-600" : "text-gray-500"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
};

const ActivityRow = ({ activity, qty, onChange }) => (
  <div className="flex items-center gap-2 py-1.5 border-b border-gray-100">
    <span className="text-lg">{activity.icon}</span>
    <span className="flex-1 text-sm">{activity.label}</span>
    <span className="text-xs text-gray-400 w-12 text-right">{activity.points > 0 ? "+" : ""}{activity.points}/{activity.unit === "horas" ? "h" : "x"}</span>
    <div className="flex items-center gap-1">
      <button onClick={() => onChange(Math.max(0, qty - 1))} className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm font-bold">−</button>
      <span className="w-8 text-center font-bold text-sm">{qty}</span>
      <button onClick={() => onChange(qty + 1)} className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm font-bold">+</button>
    </div>
    <span className={`w-10 text-right text-sm font-bold ${activity.points * qty > 0 ? "text-emerald-600" : activity.points * qty < 0 ? "text-red-500" : "text-gray-300"}`}>
      {activity.points * qty !== 0 ? (activity.points * qty > 0 ? "+" : "") + activity.points * qty : "·"}
    </span>
  </div>
);

// Pantalla de selección de jugador
const PlayerSelect = ({ onSelect }) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
    <div className="text-center px-6">
      <h1 className="text-3xl font-black text-gray-800 mb-2">⚖️ Dar vs Recibir</h1>
      <p className="text-gray-500 mb-8">¿Quién eres?</p>
      <div className="flex flex-col gap-4">
        <button onClick={() => onSelect("padre")} className="px-12 py-6 bg-blue-600 text-white rounded-2xl text-xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition">
          👨 Padre
        </button>
        <button onClick={() => onSelect("hijo")} className="px-12 py-6 bg-purple-600 text-white rounded-2xl text-xl font-bold shadow-lg shadow-purple-200 hover:bg-purple-700 transition">
          👦 Hijo
        </button>
      </div>
    </div>
  </div>
);

export default function App() {
  const [allDays, setAllDays] = useState({});
  const [currentPlayer, setCurrentPlayer] = useState(() => localStorage.getItem("dvr_player") || null);
  const [view, setView] = useState("registro");
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [connected, setConnected] = useState(false);
  const saveTimeout = useRef(null);

  // Escuchar Firebase en tiempo real
  useEffect(() => {
    const unsubscribe = onDataChange((data) => {
      setAllDays(data);
      setConnected(true);
    });
    return () => { if (typeof unsubscribe === "function") unsubscribe(); };
  }, []);

  const selectPlayer = (p) => {
    setCurrentPlayer(p);
    localStorage.setItem("dvr_player", p);
  };

  if (!currentPlayer) return <PlayerSelect onSelect={selectPlayer} />;

  const dayData = allDays[selectedDate]?.[currentPlayer] || {};

  const setQty = (actId, qty) => {
    const updated = { ...dayData, [actId]: qty };
    // Actualización optimista local
    setAllDays((prev) => ({
      ...prev,
      [selectedDate]: { ...prev[selectedDate], [currentPlayer]: updated },
    }));
    // Debounce para no saturar Firebase
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
      saveDay(selectedDate, currentPlayer, updated);
    }, 500);
  };

  const todayPadre = calcPoints(allDays, "padre", selectedDate);
  const todayHijo = calcPoints(allDays, "hijo", selectedDate);
  const totalFamily = todayPadre.net + todayHijo.net;
  const allDates = Object.keys(allDays);

  const allTimeFamilyNet = allDates.reduce((sum, date) =>
    sum + calcPoints(allDays, "padre", date).net + calcPoints(allDays, "hijo", date).net, 0);

  const currentGoal = FAMILY_GOALS.find((g) => allTimeFamilyNet < g.target) || FAMILY_GOALS[FAMILY_GOALS.length - 1];
  const goalProgress = Math.min((allTimeFamilyNet / currentGoal.target) * 100, 100);

  const streak = (() => {
    let count = 0;
    const d = new Date();
    while (count < 365) {
      const key = d.toISOString().split("T")[0];
      const pNet = calcPoints(allDays, currentPlayer, key).net;
      if (pNet <= 0 && count > 0) break;
      if (pNet > 0) count++;
      else if (count === 0 && key !== TODAY) break;
      d.setDate(d.getDate() - 1);
    }
    return count;
  })();

  const pts = calcPoints(allDays, currentPlayer, selectedDate);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-lg mx-auto px-3 pb-24">
        {/* Header */}
        <div className="pt-4 pb-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black text-gray-800">⚖️ Dar vs Recibir</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-400" : "bg-red-400"}`} />
              <span className="text-xs text-gray-400">{connected ? "Sincronizado" : "Conectando..."}</span>
            </div>
          </div>
          <button onClick={() => { setCurrentPlayer(null); localStorage.removeItem("dvr_player"); }}
            className="text-xs text-gray-400 hover:text-gray-600 bg-white px-3 py-1.5 rounded-lg shadow">
            {currentPlayer === "padre" ? "👨" : "👦"} Cambiar
          </button>
        </div>

        {/* Player Toggle */}
        <div className="flex gap-2 mb-3">
          {["padre", "hijo"].map((p) => {
            const pPts = calcPoints(allDays, p, selectedDate);
            return (
              <button key={p} onClick={() => selectPlayer(p)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  currentPlayer === p
                    ? p === "padre" ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "bg-purple-600 text-white shadow-lg shadow-purple-200"
                    : "bg-white text-gray-600 shadow"
                }`}>
                {p === "padre" ? "👨 Padre" : "👦 Hijo"}
                <span className={`ml-2 text-xs ${currentPlayer === p ? "text-white/80" : "text-gray-400"}`}>
                  {pPts.net > 0 ? "+" : ""}{pPts.net} pts
                </span>
              </button>
            );
          })}
        </div>

        {/* Family Goal */}
        <div className="bg-white rounded-xl p-3 shadow mb-3">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="font-bold text-gray-700">🎯 {currentGoal.label}</span>
            <span className="text-gray-500">{allTimeFamilyNet}/{currentGoal.target} → {currentGoal.reward}</span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${goalProgress}%` }} />
          </div>
        </div>

        {/* Date */}
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setSelectedDate(d.toISOString().split("T")[0]); }}
            className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center">◀</button>
          <div className="text-center">
            <span className="text-sm font-bold text-gray-700">
              {selectedDate === TODAY ? "Hoy" : new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" })}
            </span>
            {streak > 0 && <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">🔥 {streak} días</span>}
          </div>
          <button onClick={() => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); const next = d.toISOString().split("T")[0]; if (next <= TODAY) setSelectedDate(next); }}
            className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center">▶</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-3 bg-white rounded-xl p-1 shadow">
          {[{ id: "registro", label: "📝 Registro" }, { id: "stats", label: "📊 Stats" }, { id: "versus", label: "⚔️ Versus" }].map((t) => (
            <button key={t.id} onClick={() => setView(t.id)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${view === t.id ? "bg-blue-100 text-blue-700" : "text-gray-500"}`}
              style={view === t.id ? { backgroundColor: currentPlayer === "padre" ? "#dbeafe" : "#ede9fe" } : {}}>
              {t.label}
            </button>
          ))}
        </div>

        {/* REGISTRO */}
        {view === "registro" && (
          <div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-emerald-600">+{pts.dar}</div>
                <div className="text-xs text-emerald-600/70">Dar</div>
              </div>
              <div className="bg-red-50 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-red-500">-{pts.recibir}</div>
                <div className="text-xs text-red-500/70">Recibir</div>
              </div>
              <div className={`rounded-xl p-3 text-center ${pts.net >= 0 ? "bg-blue-50" : "bg-orange-50"}`}>
                <div className={`text-lg font-black ${pts.net >= 0 ? "text-blue-600" : "text-orange-600"}`}>
                  {pts.net > 0 ? "+" : ""}{pts.net}
                </div>
                <div className="text-xs text-gray-500">Neto</div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 shadow mb-3">
              <h3 className="font-bold text-emerald-700 text-sm mb-2">🌟 Lo que das / contribuyes</h3>
              {ACTIVITIES.dar.map((a) => (
                <ActivityRow key={a.id} activity={a} qty={dayData[a.id] || 0} onChange={(v) => setQty(a.id, v)} />
              ))}
            </div>
            <div className="bg-white rounded-xl p-3 shadow">
              <h3 className="font-bold text-red-600 text-sm mb-2">📱 Lo que recibes / consumes</h3>
              {ACTIVITIES.recibir.map((a) => (
                <ActivityRow key={a.id} activity={a} qty={dayData[a.id] || 0} onChange={(v) => setQty(a.id, v)} />
              ))}
            </div>
          </div>
        )}

        {/* STATS */}
        {view === "stats" && (
          <div>
            <div className="bg-white rounded-xl p-4 shadow mb-3">
              <h3 className="font-bold text-sm text-gray-700 mb-2">📈 Últimos 7 días</h3>
              <div className="flex gap-4 text-xs text-gray-500 mb-1">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400 inline-block" /> Dar</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" /> Recibir</span>
              </div>
              <WeekChart days={allDays} player={currentPlayer} />
            </div>
            <div className="bg-white rounded-xl p-4 shadow mb-3">
              <h3 className="font-bold text-sm text-gray-700 mb-3">🏅 Top actividades hoy</h3>
              <BarChart
                data={ALL_ACTIVITIES
                  .map((a) => ({ label: a.icon + " " + a.label.substring(0, 12), value: a.points * (dayData[a.id] || 0) }))
                  .filter((d) => d.value !== 0)
                  .sort((a, b) => b.value - a.value)}
              />
              {ALL_ACTIVITIES.every((a) => !(dayData[a.id] || 0)) && (
                <p className="text-sm text-gray-400 text-center py-4">Sin actividades registradas aún</p>
              )}
            </div>
            <div className="bg-white rounded-xl p-4 shadow">
              <h3 className="font-bold text-sm text-gray-700 mb-2">📅 Resumen acumulado</h3>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-emerald-50 rounded-lg p-3">
                  <div className="text-2xl font-black text-emerald-600">
                    {allDates.reduce((s, d) => s + calcPoints(allDays, currentPlayer, d).dar, 0)}
                  </div>
                  <div className="text-xs text-emerald-600/70">Total Dar</div>
                </div>
                <div className="bg-red-50 rounded-lg p-3">
                  <div className="text-2xl font-black text-red-500">
                    {allDates.reduce((s, d) => s + calcPoints(allDays, currentPlayer, d).recibir, 0)}
                  </div>
                  <div className="text-xs text-red-500/70">Total Recibir</div>
                </div>
                <div className="bg-amber-50 rounded-lg p-3">
                  <div className="text-2xl font-black text-amber-600">🔥 {streak}</div>
                  <div className="text-xs text-amber-600/70">Racha actual</div>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-2xl font-black text-blue-600">
                    {allDates.filter((d) => calcPoints(allDays, currentPlayer, d).net > 0).length}
                  </div>
                  <div className="text-xs text-blue-600/70">Días positivos</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VERSUS */}
        {view === "versus" && (
          <div>
            <div className="bg-white rounded-xl p-4 shadow mb-3">
              <h3 className="font-bold text-sm text-gray-700 mb-3 text-center">⚔️ Hoy: Padre vs Hijo</h3>
              <div className="flex items-center gap-3">
                <div className="flex-1 text-center">
                  <div className="text-3xl font-black text-blue-600">{todayPadre.net > 0 ? "+" : ""}{todayPadre.net}</div>
                  <div className="text-xs text-gray-500">👨 Padre</div>
                  <div className="text-xs text-emerald-500">+{todayPadre.dar} dar</div>
                  <div className="text-xs text-red-400">-{todayPadre.recibir} recibir</div>
                </div>
                <div className="text-4xl font-black text-gray-300">vs</div>
                <div className="flex-1 text-center">
                  <div className="text-3xl font-black text-purple-600">{todayHijo.net > 0 ? "+" : ""}{todayHijo.net}</div>
                  <div className="text-xs text-gray-500">👦 Hijo</div>
                  <div className="text-xs text-emerald-500">+{todayHijo.dar} dar</div>
                  <div className="text-xs text-red-400">-{todayHijo.recibir} recibir</div>
                </div>
              </div>
              <div className="mt-3 h-4 rounded-full overflow-hidden flex bg-gray-100">
                {(todayPadre.dar + todayHijo.dar) > 0 && (<>
                  <div className="bg-blue-500 h-full" style={{ width: `${(todayPadre.dar / (todayPadre.dar + todayHijo.dar)) * 100}%` }} />
                  <div className="bg-purple-500 h-full" style={{ width: `${(todayHijo.dar / (todayPadre.dar + todayHijo.dar)) * 100}%` }} />
                </>)}
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 shadow mb-3">
              <h3 className="font-bold text-sm text-gray-700 mb-3">🏆 Ranking acumulado</h3>
              {["padre", "hijo"].map((p) => {
                const totalNet = allDates.reduce((s, d) => s + calcPoints(allDays, p, d).net, 0);
                const totalDar = allDates.reduce((s, d) => s + calcPoints(allDays, p, d).dar, 0);
                return (
                  <div key={p} className={`flex items-center gap-3 p-3 rounded-lg mb-2 ${p === "padre" ? "bg-blue-50" : "bg-purple-50"}`}>
                    <span className="text-2xl">{p === "padre" ? "👨" : "👦"}</span>
                    <div className="flex-1">
                      <div className="font-bold text-sm capitalize">{p}</div>
                      <div className="text-xs text-gray-500">Total dado: +{totalDar}</div>
                    </div>
                    <div className={`text-xl font-black ${totalNet >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {totalNet > 0 ? "+" : ""}{totalNet}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 shadow">
              <h3 className="font-bold text-sm text-gray-700 mb-2">👨‍👦 Familia combinada hoy</h3>
              <div className="text-center">
                <div className={`text-4xl font-black ${totalFamily >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                  {totalFamily > 0 ? "+" : ""}{totalFamily}
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {totalFamily > 10 ? "🌟 ¡Día espectacular en familia!" :
                   totalFamily > 0 ? "💪 ¡Buen día! Habéis dado más de lo que habéis recibido." :
                   totalFamily === 0 ? "⚖️ Equilibrio. ¿Podéis dar un poco más?" :
                   "📱 Hoy gana el consumo. ¡Mañana se cambia!"}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
