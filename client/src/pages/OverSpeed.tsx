import { useState, useEffect } from "react";

const DATA_KEY = "overspeed_services";
const HISTORY_KEY = "overspeed_history";
const EVENTS_KEY = "overspeed_events";

interface Service {
  nome: string;
  max: number;
  min: number;
}

interface HistoryEntry {
  id: string;
  timestamp: string;
  baseTotal: number;
  totalFinal: number;
  lucro: number;
  sobrou: number;
  taxaCarlos: number;
}

interface Event {
  id: string;
  tipo: "encontro" | "corrida_organizada" | "corrida_ilegal" | "personalizado";
  nome: string;
  data: string;
  local: string;
  organizador: string;
  descricao?: string;
}

const DEFAULT_SERVICES: Service[] = [
  { nome: "Chave Inglesa", max: 1500, min: 1000 },
  { nome: "Kit Simples", max: 3000, min: 1500 },
  { nome: "Kit Avançado", max: 6000, min: 4000 },
  { nome: "Conserto", max: 2000, min: 1000 },
  { nome: "Troca de Pneu", max: 900, min: 700 },
  { nome: "Reboque", max: 600, min: 400 },
];

const fmt = (n: number): string => {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const parseBR = (s: string): number => {
  if (!s) return 0;
  return Number(s.replace(/\./g, "").replace(/,/g, "."));
};

function SpeedometerSVG({
  value,
  maxValue,
  label,
}: {
  value: number;
  maxValue: number;
  label: string;
}) {
  const percentage = Math.min((value / maxValue) * 100, 100);
  const angle = (percentage / 100) * 180 - 90;
  const rad = (angle * Math.PI) / 180;
  const cx = 100,
    cy = 100;
  const r = 70;
  const x = cx + r * Math.cos(rad);
  const y = cy + r * Math.sin(rad);

  return (
    <svg viewBox="0 0 200 150" style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="speedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#001a33" />
          <stop offset="100%" stopColor="#003d66" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 5} fill="url(#speedGrad)" stroke="#00c2ff" strokeWidth="2" />
      <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#00c2ff" strokeWidth="3" />
      <text x={cx} y={cy - 50} textAnchor="middle" fill="#00c2ff" fontSize="10" fontWeight="bold">
        500K
      </text>
      <text x={cx + 55} y={cy + 15} textAnchor="middle" fill="#00c2ff" fontSize="10" fontWeight="bold">
        900K
      </text>
      <circle cx={x} cy={y} r="4" fill="#00c2ff" />
      <line x1={cx} y1={cy} x2={x} y2={y} stroke="#ffffff" strokeWidth="2" />
      <circle cx={cx} cy={cy} r="3" fill="#ffffff" />
      <text x={cx} y={cy + 30} textAnchor="middle" fill="#00c2ff" fontSize="12" fontWeight="bold">
        R$ {fmt(value)}
      </text>
      <text x={cx} y={cy + 45} textAnchor="middle" fill="#7c8798" fontSize="10">
        {label}
      </text>
    </svg>
  );
}

function GaugeSVG({ pct }: { pct: number }) {
  const angle = (pct / 100) * 180 - 90;
  const rad = (angle * Math.PI) / 180;
  const cx = 100,
    cy = 100;
  const r = 60;
  const x = cx + r * Math.cos(rad);
  const y = cy + r * Math.sin(rad);

  return (
    <svg viewBox="0 0 200 150" style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#001a33" />
          <stop offset="100%" stopColor="#003d66" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 5} fill="url(#gaugeGrad)" stroke="#00c2ff" strokeWidth="2" />
      <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#00c2ff" strokeWidth="3" />
      <text x={cx - 50} y={cy + 15} fill="#7c8798" fontSize="10">
        0%
      </text>
      <text x={cx + 50} y={cy + 15} fill="#7c8798" fontSize="10">
        100%
      </text>
      <circle cx={x} cy={y} r="4" fill="#00c2ff" />
      <line x1={cx} y1={cy} x2={x} y2={y} stroke="#ffffff" strokeWidth="2" />
      <circle cx={cx} cy={cy} r="3" fill="#ffffff" />
    </svg>
  );
}

export default function OverSpeed() {
  // State
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);
  const [selected, setSelected] = useState<Map<number, number>>(new Map());
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [editMode, setEditMode] = useState(false);
  const [storedPin, setStoredPin] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<number, { max: number; min: number }>>({});
  const [tunningCarro, setTunningCarro] = useState("0,00");
  const [temTunning, setTemTunning] = useState(false);
  const [taxaMod, setTaxaMod] = useState("140");
  const [valorConcerto, setValorConcerto] = useState("0,00");
  const [taxaCarlos, setTaxaCarlos] = useState("5");
  const [concertoManuallyEdited, setConcertoManuallyEdited] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  // Tab and Events state
  const [currentTab, setCurrentTab] = useState<"calculadora" | "eventos">("calculadora");
  const [events, setEvents] = useState<Event[]>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<{
    tipo: "encontro" | "corrida_organizada" | "corrida_ilegal" | "personalizado";
    nome: string;
    data: string;
    local: string;
    organizador: string;
    descricao: string;
  }>({
    tipo: "encontro",
    nome: "",
    data: "",
    local: "",
    organizador: "",
    descricao: "",
  });

  // Computed values
  const somaServicos = Array.from(selected.entries()).reduce(
    (acc, [idx, qty]) => acc + services[idx].max * qty,
    0
  );
  const tunning = parseBR(tunningCarro);
  const baseTotal = somaServicos + tunning;
  const tMod = Number(taxaMod) / 100;
  const totalFinal = baseTotal * tMod;
  const concerto = parseBR(valorConcerto);
  const tCarlos = Number(taxaCarlos) / 100;
  const lucro = concerto * tCarlos;
  const sobrou = concerto - lucro;

  // Effects
  useEffect(() => {
    if (!concertoManuallyEdited) {
      setValorConcerto(fmt(totalFinal));
    }
  }, [totalFinal, concertoManuallyEdited]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) setHistory(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(EVENTS_KEY);
      if (saved) setEvents(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  // History functions
  const saveToHistory = () => {
    const newEntry: HistoryEntry = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString("pt-BR"),
      baseTotal,
      totalFinal,
      lucro,
      sobrou,
      taxaCarlos: Number(taxaCarlos),
    };
    const updated = [newEntry, ...history].slice(0, 10);
    setHistory(updated);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  const exportToPDF = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString("pt-BR").replace(/\//g, "-");
    const timeStr = now.toLocaleTimeString("pt-BR").replace(/:/g, "-");
    const fileName = `NF_${dateStr}_${timeStr}.txt`;

    const doc = `
OVERSPEED - CALCULADORA DE REPASSE & TUNING
${"=".repeat(50)}

Data: ${new Date().toLocaleString("pt-BR")}

--- RESUMO DO CÁLCULO ---
Valor Base (Serviços): R$ ${fmt(baseTotal)}
Taxa de Modificação: ${taxaMod}%
Total a Cobrar: R$ ${fmt(totalFinal)}

--- REPASSE ---
Valor do Concerto: R$ ${fmt(concerto)}
Taxa do Carlos: ${taxaCarlos}%
Lucro do Carlos: R$ ${fmt(lucro)}
Total que Sobrou: R$ ${fmt(sobrou)}

${"=".repeat(50)}
Gerado em ${new Date().toLocaleString("pt-BR")}
    `;
    const blob = new Blob([doc], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Event functions
  const saveEvent = () => {
    if (!eventForm.nome || !eventForm.data || !eventForm.local || !eventForm.organizador) {
      alert("Preencha todos os campos obrigatórios!");
      return;
    }

    let updated;
    if (editingEvent) {
      updated = events.map((e) => (e.id === editingEvent ? { ...e, ...eventForm } : e));
    } else {
      updated = [...events, { id: Date.now().toString(), ...eventForm }];
    }

    setEvents(updated);
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }

    setEventForm({ tipo: "encontro", nome: "", data: "", local: "", organizador: "", descricao: "" });
    setShowEventForm(false);
    setEditingEvent(null);
  };

  const deleteEvent = (id: string) => {
    const updated = events.filter((e) => e.id !== id);
    setEvents(updated);
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  const startEditEvent = (event: Event) => {
    setEventForm({
      tipo: event.tipo,
      nome: event.nome,
      data: event.data,
      local: event.local,
      organizador: event.organizador,
      descricao: event.descricao || "",
    });
    setEditingEvent(event.id);
    setShowEventForm(true);
  };

  const toggleService = (idx: number) => {
    if (editMode) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(idx)) {
        next.delete(idx);
        setQuantities((q) => {
          const newQ = { ...q };
          delete newQ[idx];
          return newQ;
        });
      } else {
        next.set(idx, 1);
        setQuantities((q) => ({ ...q, [idx]: 1 }));
      }
      return next;
    });
  };

  const updateQuantity = (idx: number, qty: number) => {
    if (qty <= 0) {
      setSelected((prev) => {
        const next = new Map(prev);
        next.delete(idx);
        return next;
      });
      setQuantities((q) => {
        const newQ = { ...q };
        delete newQ[idx];
        return newQ;
      });
    } else {
      setSelected((prev) => new Map(prev).set(idx, qty));
      setQuantities((q) => ({ ...q, [idx]: qty }));
    }
  };

  const handleEditPencil = () => {
    if (editMode) {
      handleSaveEdits();
      return;
    }

    const attempt = prompt("Digite a senha para editar valores:");
    if (attempt === null) return;

    if (storedPin && attempt !== storedPin) {
      alert("Senha incorreta.");
      return;
    }

    if (!storedPin) {
      const confirm = prompt("Defina uma senha para editar valores:");
      if (confirm === null) return;
      setStoredPin(confirm);
    }

    const ev: Record<number, { max: number; min: number }> = {};
    services.forEach((s, idx) => {
      ev[idx] = { max: s.max, min: s.min };
    });
    setEditValues(ev);
    setEditMode(true);
  };

  const handleSaveEdits = () => {
    const updated = services.map((s, idx) => ({
      ...s,
      max: editValues[idx]?.max ?? s.max,
      min: editValues[idx]?.min ?? s.min,
    }));
    setServices(updated);
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
    setEditMode(false);
    setEditValues({});
  };

  const handleTunningBlur = () => {
    setTunningCarro(fmt(parseBR(tunningCarro)));
  };

  const handleConcertoBlur = () => {
    setValorConcerto(fmt(parseBR(valorConcerto)));
  };

  return (
    <div className="overspeed-body">
      <div className="overspeed-wrap">
        {/* HEADER */}
        <div className="overspeed-head">
          <h1>OVERSPEED</h1>
          <p>Calculadora de Repasse &amp; Tuning</p>
        </div>

        {/* TAB NAVIGATION */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            marginBottom: "20px",
            justifyContent: "center",
            borderBottom: "2px solid var(--line)",
            paddingBottom: "12px",
          }}
        >
          <button
            onClick={() => setCurrentTab("calculadora")}
            style={{
              background: currentTab === "calculadora" ? "#00c2ff" : "transparent",
              color: currentTab === "calculadora" ? "#0b0e13" : "#7c8798",
              border: "none",
              borderRadius: "8px",
              padding: "10px 20px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "bold",
              letterSpacing: "0.5px",
              textTransform: "uppercase",
              transition: "all 0.2s",
            }}
          >
            💰 Calculadora
          </button>
          <button
            onClick={() => setCurrentTab("eventos")}
            style={{
              background: currentTab === "eventos" ? "#00c2ff" : "transparent",
              color: currentTab === "eventos" ? "#0b0e13" : "#7c8798",
              border: "none",
              borderRadius: "8px",
              padding: "10px 20px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "bold",
              letterSpacing: "0.5px",
              textTransform: "uppercase",
              transition: "all 0.2s",
            }}
          >
            🏁 Eventos
          </button>
        </div>

        {/* TAB CONTENT */}
        {currentTab === "calculadora" ? (
          <>
            {/* SECTION 1 — Tabela de Serviços */}
            <div className="sec-label">
              <span className="n">1</span>Tabela de Serviços
              <button
                id="editPencil"
                className={`pencil-btn${editMode ? " unlocked" : ""}`}
                title="Editar valores"
                onClick={handleEditPencil}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            </div>
            <div className="card">
              <div className="services-grid">
                {services.map((service, idx) => (
                  <div
                    key={idx}
                    className={`service-bar${selected.has(idx) ? " selected" : ""}`}
                    onClick={() => !editMode && toggleService(idx)}
                    style={{ cursor: editMode ? "default" : "pointer" }}
                  >
                    <div className="service-name">{service.nome}</div>
                    <div className="service-range">
                      Max <span style={{ color: "#3ddc84" }}>R$ {fmt(service.max)}</span> - Min{" "}
                      <span style={{ color: "#3ddc84" }}>R$ {fmt(service.min)}</span>
                    </div>
                    <div className="service-mid">R$ {fmt((service.max + service.min) / 2)}</div>

                    {editMode ? (
                      <div style={{ marginTop: "8px", display: "flex", gap: "8px", fontSize: "11px" }}>
                        <input
                          type="number"
                          value={editValues[idx]?.max ?? service.max}
                          onChange={(e) =>
                            setEditValues((prev) => ({
                              ...prev,
                              [idx]: { ...prev[idx], max: Number(e.target.value) },
                            }))
                          }
                          style={{
                            flex: 1,
                            background: "rgba(0,194,255,0.1)",
                            border: "1px solid var(--line)",
                            color: "#fff",
                            borderRadius: "4px",
                            padding: "4px",
                          }}
                          placeholder="Max"
                        />
                        <input
                          type="number"
                          value={editValues[idx]?.min ?? service.min}
                          onChange={(e) =>
                            setEditValues((prev) => ({
                              ...prev,
                              [idx]: { ...prev[idx], min: Number(e.target.value) },
                            }))
                          }
                          style={{
                            flex: 1,
                            background: "rgba(0,194,255,0.1)",
                            border: "1px solid var(--line)",
                            color: "#fff",
                            borderRadius: "4px",
                            padding: "4px",
                          }}
                          placeholder="Min"
                        />
                      </div>
                    ) : selected.has(idx) ? (
                      <div style={{ marginTop: "8px" }}>
                        <label style={{ fontSize: "11px", color: "#7c8798" }}>
                          {service.nome === "Reboque" ? "KM Qtd:" : "Qtd:"}
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={quantities[idx] ?? 1}
                          onChange={(e) => updateQuantity(idx, Number(e.target.value))}
                          style={{
                            width: "100%",
                            background: "rgba(0,194,255,0.1)",
                            border: "1px solid var(--line)",
                            color: "#00c2ff",
                            borderRadius: "4px",
                            padding: "6px",
                            marginTop: "4px",
                            fontSize: "12px",
                            fontWeight: "bold",
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 2 — Tuning */}
            <div className="sec-label">
              <span className="n">2</span>Tuning — Total a Cobrar
            </div>
            <div className="card">
              <div className="row">
                <div className="field">
                  <label className="overspeed-label">Preço Base do Serviço</label>
                  <div className="inputbox">
                    <input
                      type="text"
                      className="overspeed-input"
                      value={fmt(baseTotal)}
                      readOnly
                    />
                    <span className="suffix">R$</span>
                  </div>
                </div>
                <div className="field">
                  <label className="overspeed-label">Houve Tunning de Carro?</label>
                  <input
                    type="checkbox"
                    checked={temTunning}
                    onChange={(e) => setTemTunning(e.target.checked)}
                    style={{ width: "20px", height: "20px", cursor: "pointer" }}
                  />
                </div>
              </div>

              {temTunning && (
                <div className="row">
                  <div className="field">
                    <label className="overspeed-label">Valor do Tunning</label>
                    <div className="inputbox">
                      <input
                        type="text"
                        className="overspeed-input"
                        value={tunningCarro}
                        onChange={(e) => setTunningCarro(e.target.value)}
                        onBlur={handleTunningBlur}
                      />
                      <span className="suffix">R$</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="row">
                <div className="stat cobrar" style={{ flex: 1 }}>
                  <div className="k">Valor do Concerto (Serviços + Tunning)</div>
                  <div className="v">R$ {fmt(totalFinal)}</div>
                </div>
              </div>
            </div>

            <div className="sec-label">
              <span className="n">2.1</span>Taxa de Modificação
            </div>
            <div className="card">
              <div className="row">
                <div className="field">
                  <label className="overspeed-label">Taxa de Modificação</label>
                  <div className="inputbox">
                    <input
                      type="number"
                      className="overspeed-input"
                      min={0}
                      max={500}
                      step="0.1"
                      value={taxaMod}
                      onChange={(e) => setTaxaMod(e.target.value)}
                    />
                    <span className="suffix">%</span>
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="stat cobrar" style={{ flex: 1 }}>
                  <div className="k">Total a Cobrar (Valor do Concerto × Taxa de Modificação)</div>
                  <div className="v">R$ {fmt(totalFinal)}</div>
                </div>
              </div>
            </div>

            <div className="arrow-row">
              <div className="line"></div> vai para valor do concerto <div className="line"></div>
            </div>

            {/* SECTION 3 — Repasse */}
            <div className="sec-label">
              <span className="n">3</span>Repasse — Lucro do Carlos
            </div>
            <div className="card">
              <div className="row">
                <div className="field">
                  <label className="overspeed-label">Taxa do Carlos</label>
                  <div className="inputbox">
                    <input
                      type="number"
                      className="overspeed-input"
                      min={0}
                      max={100}
                      step="0.1"
                      value={taxaCarlos}
                      onChange={(e) => setTaxaCarlos(e.target.value)}
                    />
                    <span className="suffix">%</span>
                  </div>
                </div>
                <div className="field">
                  <label className="overspeed-label">Valor do Concerto</label>
                  <div className="inputbox">
                    <input
                      type="text"
                      className="overspeed-input"
                      value={valorConcerto}
                      onChange={(e) => setValorConcerto(e.target.value)}
                      onBlur={handleConcertoBlur}
                    />
                    <span className="suffix">R$</span>
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="stat lucro">
                  <div className="k">Lucro do Carlos</div>
                  <div className="v">R$ {fmt(lucro)}</div>
                </div>
                <div className="stat sobrou">
                  <div className="k">Total que Sobrou</div>
                  <div className="v">R$ {fmt(sobrou)}</div>
                </div>
              </div>

              <div className="row">
                <div className="speedometer-wrap">
                  <SpeedometerSVG value={lucro} maxValue={500000} label="Lucro do Carlos" />
                </div>
                <div className="speedometer-wrap">
                  <SpeedometerSVG value={totalFinal} maxValue={900000} label="Total a Cobrar" />
                </div>
              </div>

              <div className="gauge-wrap">
                <GaugeSVG pct={Number(taxaCarlos)} />
                <div className="gauge-caption">Taxa do Carlos aplicada</div>
                <div className="gauge-value">{Number(taxaCarlos)}%</div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div
              style={{
                display: "flex",
                gap: "12px",
                marginBottom: "20px",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                onClick={saveToHistory}
                style={{
                  background: "#00c2ff",
                  color: "#0b0e13",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 20px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "0.5px",
                  transition: "all 0.2s",
                  textTransform: "uppercase",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                💾 Salvar no Histórico
              </button>
              <button
                onClick={exportToPDF}
                style={{
                  background: "#3ddc84",
                  color: "#0b0e13",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 20px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "0.5px",
                  transition: "all 0.2s",
                  textTransform: "uppercase",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                📄 Exportar para Arquivo (NF)
              </button>
            </div>

            {/* HISTORY */}
            {history.length > 0 && (
              <div
                style={{
                  background: "linear-gradient(180deg, var(--panel-2), var(--panel))",
                  border: "1px solid var(--line)",
                  borderRadius: "14px",
                  padding: "20px",
                  marginBottom: "20px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: "bold",
                    letterSpacing: "1.5px",
                    textTransform: "uppercase",
                    color: "#ffffff",
                    marginBottom: "12px",
                  }}
                >
                  📋 Últimos Cálculos
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    maxHeight: "300px",
                    overflowY: "auto",
                  }}
                >
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        background: "rgba(0,194,255,0.05)",
                        border: "1px solid var(--line)",
                        borderRadius: "8px",
                        padding: "10px",
                        fontSize: "11px",
                        color: "#7c8798",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onClick={() => {
                        setValorConcerto(fmt(entry.totalFinal));
                        setConcertoManuallyEdited(true);
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "rgba(0,194,255,0.1)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "rgba(0,194,255,0.05)")
                      }
                    >
                      <div style={{ color: "#00c2ff", fontWeight: "bold", marginBottom: "4px" }}>
                        {entry.timestamp}
                      </div>
                      <div>Total: R$ {fmt(entry.totalFinal)} | Lucro: R$ {fmt(entry.lucro)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* EVENTOS TAB */}
            <div className="sec-label">
              <span className="n">🏁</span>Gerenciador de Eventos
            </div>

            <div style={{ marginBottom: "20px" }}>
              <button
                onClick={() => {
                  setShowEventForm(!showEventForm);
                  if (showEventForm) {
                    setEditingEvent(null);
                    setEventForm({
                      tipo: "encontro",
                      nome: "",
                      data: "",
                      local: "",
                      organizador: "",
                      descricao: "",
                    });
                  }
                }}
                style={{
                  background: "#00c2ff",
                  color: "#0b0e13",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 20px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "0.5px",
                  textTransform: "uppercase",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                {showEventForm ? "❌ Cancelar" : "➕ Novo Evento"}
              </button>
            </div>

            {showEventForm && (
              <div
                className="card"
                style={{
                  background: "linear-gradient(180deg, var(--panel-2), var(--panel))",
                  border: "1px solid var(--line)",
                  borderRadius: "14px",
                  padding: "20px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Tipo de Evento</label>
                  <select
                    value={eventForm.tipo}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        tipo: e.target.value as "encontro" | "corrida_organizada" | "corrida_ilegal" | "personalizado",
                      })
                    }
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      fontWeight: "bold",
                      marginTop: "8px",
                    }}
                  >
                    <option value="encontro">🚗 Encontro de Carro e Moto</option>
                    <option value="corrida_organizada">🏁 Corrida Organizada</option>
                    <option value="corrida_ilegal">⚡ Corrida Ilegal</option>
                    <option value="personalizado">✨ Evento Personalizado</option>
                  </select>
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Nome do Evento</label>
                  <input
                    type="text"
                    value={eventForm.nome}
                    onChange={(e) => setEventForm({ ...eventForm, nome: e.target.value })}
                    placeholder="Ex: Encontro no Pier"
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      marginTop: "8px",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Data do Evento</label>
                  <input
                    type="datetime-local"
                    value={eventForm.data}
                    onChange={(e) => setEventForm({ ...eventForm, data: e.target.value })}
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      marginTop: "8px",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Local (Mapa GTA V)</label>
                  <input
                    type="text"
                    value={eventForm.local}
                    onChange={(e) => setEventForm({ ...eventForm, local: e.target.value })}
                    placeholder="Ex: Pier, Vinewood, Pillbox Hill"
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      marginTop: "8px",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Organizador</label>
                  <input
                    type="text"
                    value={eventForm.organizador}
                    onChange={(e) => setEventForm({ ...eventForm, organizador: e.target.value })}
                    placeholder="Ex: Carlos"
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      marginTop: "8px",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label className="overspeed-label">Descrição (Opcional)</label>
                  <textarea
                    value={eventForm.descricao}
                    onChange={(e) => setEventForm({ ...eventForm, descricao: e.target.value })}
                    placeholder="Detalhes adicionais sobre o evento"
                    style={{
                      width: "100%",
                      background: "rgba(0,194,255,0.1)",
                      border: "1px solid var(--line)",
                      color: "#fff",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "13px",
                      marginTop: "8px",
                      minHeight: "80px",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <button
                  onClick={saveEvent}
                  style={{
                    background: "#3ddc84",
                    color: "#0b0e13",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 20px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "bold",
                    letterSpacing: "0.5px",
                    textTransform: "uppercase",
                    transition: "all 0.2s",
                    width: "100%",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                >
                  {editingEvent ? "✏️ Atualizar Evento" : "✅ Criar Evento"}
                </button>
              </div>
            )}

            {/* EVENTS LIST */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "15px",
              }}
            >
              {events.map((event) => (
                <div
                  key={event.id}
                  style={{
                    background: "linear-gradient(180deg, var(--panel-2), var(--panel))",
                    border: "1px solid var(--line)",
                    borderRadius: "14px",
                    padding: "15px",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "start",
                      marginBottom: "10px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "bold",
                          letterSpacing: "1px",
                          textTransform: "uppercase",
                          color: "#00c2ff",
                          marginBottom: "4px",
                        }}
                      >
                        {event.tipo === "encontro"
                          ? "🚗 Encontro"
                          : event.tipo === "corrida_organizada"
                            ? "🏁 Corrida Organizada"
                            : event.tipo === "corrida_ilegal"
                              ? "⚡ Corrida Ilegal"
                              : "✨ Personalizado"}
                      </div>
                      <div
                        style={{
                          fontSize: "14px",
                          fontWeight: "bold",
                          color: "#ffffff",
                          marginBottom: "8px",
                        }}
                      >
                        {event.nome}
                      </div>
                    </div>
                    <button
                      onClick={() => startEditEvent(event)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#00c2ff",
                        cursor: "pointer",
                        fontSize: "16px",
                        padding: "4px 8px",
                      }}
                      title="Editar evento"
                    >
                      ✏️
                    </button>
                  </div>

                  <div style={{ fontSize: "11px", color: "#7c8798", marginBottom: "8px" }}>
                    <div style={{ marginBottom: "4px" }}>
                      <strong>📅 Data:</strong> {new Date(event.data).toLocaleString("pt-BR")}
                    </div>
                    <div style={{ marginBottom: "4px" }}>
                      <strong>📍 Local:</strong> {event.local}
                    </div>
                    <div style={{ marginBottom: "4px" }}>
                      <strong>👤 Organizador:</strong> {event.organizador}
                    </div>
                    {event.descricao && (
                      <div style={{ marginBottom: "4px" }}>
                        <strong>📝 Descrição:</strong> {event.descricao}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => deleteEvent(event.id)}
                    style={{
                      background: "rgba(255,0,0,0.1)",
                      border: "1px solid rgba(255,0,0,0.3)",
                      color: "#ff6b6b",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                      fontSize: "11px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      transition: "all 0.2s",
                      width: "100%",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "rgba(255,0,0,0.2)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "rgba(255,0,0,0.1)")
                    }
                  >
                    🗑️ Deletar
                  </button>
                </div>
              ))}
            </div>

            {events.length === 0 && !showEventForm && (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px 20px",
                  color: "#7c8798",
                  fontSize: "14px",
                }}
              >
                Nenhum evento criado ainda. Clique em "➕ Novo Evento" para começar!
              </div>
            )}
          </>
        )}

        <footer className="overspeed-footer">
          OverSpeed &middot; painel de repasse gerado a partir da planilha Calculadora RP
        </footer>
      </div>
    </div>
  );
}
