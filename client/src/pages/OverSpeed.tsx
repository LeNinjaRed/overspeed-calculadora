import { useState, useRef, useEffect, useCallback } from "react";
import "../overspeed.css";

/**
 * OverSpeed — Calculadora de Repasse & Tuning
 * Design: dark automotive panel with cyan/blue/yellow accents
 * All logic ported faithfully from the original standalone HTML.
 */

const DEFAULT_SERVICES = [
  { nome: "Chave Inglesa", max: 1500, min: 1000 },
  { nome: "Kit Simples", max: 3000, min: 1500 },
  { nome: "Kit Avançado", max: 6000, min: 4000 },
  { nome: "Conserto", max: 2000, min: 1000 },
  { nome: "Troca de Pneu", max: 900, min: 700 },
  { nome: "Reboque", max: 600, min: 400 },
];

const PIN_KEY = "overspeed_pin";
const DATA_KEY = "overspeed_services_custom";

function fmt(n: number): string {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseBR(str: string | number): number {
  if (typeof str !== "string") return Number(str) || 0;
  const clean = str
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  return parseFloat(clean) || 0;
}

function arcPath(a0: number, a1: number, radius: number): string {
  const cx = 130,
    cy = 130;
  const x0 = cx + radius * Math.cos(a0),
    y0 = cy - radius * Math.sin(a0);
  const x1 = cx + radius * Math.cos(a1),
    y1 = cy - radius * Math.sin(a1);
  const large = a0 - a1 > Math.PI ? 1 : 0;
  return `M ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1}`;
}

function GaugeSVG({ pct }: { pct: number }) {
  const cx = 130,
    cy = 130,
    r = 100;
  const startAngle = Math.PI;
  const endAngle = 0;
  const clamped = Math.max(0, Math.min(100, pct));
  const angle = startAngle - (startAngle - endAngle) * (clamped / 100);

  const trackPath = arcPath(startAngle, endAngle, r);
  const valuePath = arcPath(startAngle, angle, r);

  const needleX = cx + (r - 14) * Math.cos(angle);
  const needleY = cy - (r - 14) * Math.sin(angle);

  return (
    <svg width="260" height="150" viewBox="0 0 260 150">
      <path
        d={trackPath}
        fill="none"
        stroke="#232a35"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d={valuePath}
        fill="none"
        stroke="#00c2ff"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={needleX}
        y2={needleY}
        stroke="#eef1f6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="7" fill="#eef1f6" />
      <text
        x="10"
        y="145"
        fill="#7c8798"
        fontSize="11"
        fontFamily="Arial"
      >
        0%
      </text>
      <text
        x="228"
        y="145"
        fill="#7c8798"
        fontSize="11"
        fontFamily="Arial"
      >
        100%
      </text>
    </svg>
  );
}

function SpeedometerSVG({ value, maxValue = 900000, label }: { value: number; maxValue?: number; label?: string }) {
  const clamped = Math.max(0, Math.min(maxValue, value));
  const percentage = (clamped / maxValue) * 100;

  const cx = 130,
    cy = 130,
    r = 100;
  const startAngle = Math.PI + Math.PI / 4; // 225 degrees
  const endAngle = Math.PI / 4; // 45 degrees
  const angle = startAngle - (startAngle - endAngle) * (percentage / 100);

  const trackPath = arcPath(startAngle, endAngle, r);
  const valuePath = arcPath(startAngle, angle, r);

  const needleX = cx + (r - 18) * Math.cos(angle);
  const needleY = cy - (r - 18) * Math.sin(angle);

  // Tick marks and labels
  let ticks: number[] = [];
  if (maxValue === 900000) {
    ticks = [0, 100000, 200000, 300000, 400000, 500000, 600000, 700000, 800000, 900000];
  } else if (maxValue === 500000) {
    ticks = [0, 50000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 450000, 500000];
  }

  const tickElements = ticks.map((tick, idx) => {
    const tickPercentage = (tick / maxValue) * 100;
    const tickAngle = startAngle - (startAngle - endAngle) * (tickPercentage / 100);
    const innerR = r - 12;
    const outerR = r - 4;
    const x1 = cx + innerR * Math.cos(tickAngle);
    const y1 = cy - innerR * Math.sin(tickAngle);
    const x2 = cx + outerR * Math.cos(tickAngle);
    const y2 = cy - outerR * Math.sin(tickAngle);

    // Labels
    const labelR = r - 30;
    const labelX = cx + labelR * Math.cos(tickAngle);
    const labelY = cy - labelR * Math.sin(tickAngle);
    let labelText = "";
    if (maxValue === 900000) {
      labelText = tick === 0 ? "0" : tick === 500000 ? "500K" : tick === 900000 ? "900K" : "";
    } else if (maxValue === 500000) {
      labelText = tick === 0 ? "0" : tick === 250000 ? "250K" : tick === 500000 ? "500K" : "";
    }

    return (
      <g key={idx}>
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="#00c2ff"
          strokeWidth="1.5"
        />
        {labelText && (
          <text
            x={labelX}
            y={labelY}
            fill="#ffffff"
            fontSize="11"
            fontWeight="900"
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="Arial"
          >
            {labelText}
          </text>
        )}
      </g>
    );
  });

  return (
    <svg width="260" height="240" viewBox="0 0 260 240">
      {/* Background circle */}
      <circle cx={cx} cy={cy} r={r + 8} fill="#0d1117" stroke="#232a35" strokeWidth="1.5" />

      {/* Track */}
      <path
        d={trackPath}
        fill="none"
        stroke="#232a35"
        strokeWidth="16"
        strokeLinecap="round"
      />

      {/* Value path */}
      <path
        d={valuePath}
        fill="none"
        stroke="#00c2ff"
        strokeWidth="16"
        strokeLinecap="round"
      />

      {/* Ticks */}
      {tickElements}

      {/* Needle */}
      <line
        x1={cx}
        y1={cy}
        x2={needleX}
        y2={needleY}
        stroke="#eef1f6"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Center circle */}
      <circle cx={cx} cy={cy} r="8" fill="#eef1f6" />
      <circle cx={cx} cy={cy} r="5" fill="#0d1117" />

      {/* Value display */}
      <text
        x={cx}
        y={cy + 45}
        fill="#00c2ff"
        fontSize="13"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="Arial"
      >
        R$ {fmt(clamped)}
      </text>

      {/* Label */}
      {label && (
        <text
          x={cx}
          y={cy + 62}
          fill="#7c8798"
          fontSize="10"
          fontWeight="700"
          textAnchor="middle"
          fontFamily="Arial"
        >
          {label}
        </text>
      )}
    </svg>
  );
}

export default function OverSpeed() {
  // Load services from localStorage or defaults
  const [services, setServices] = useState(() => {
    try {
      const saved = localStorage.getItem(DATA_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          Array.isArray(parsed) &&
          parsed.length === DEFAULT_SERVICES.length
        ) {
          return parsed;
        }
      }
    } catch {
      /* ignore */
    }
    return JSON.parse(JSON.stringify(DEFAULT_SERVICES));
  });

  const [selected, setSelected] = useState<Map<number, number>>(new Map());
  const [editMode, setEditMode] = useState(false);
  const [editValues, setEditValues] = useState<
    Record<number, { max: number; min: number }>
  >({});
  const [quantities, setQuantities] = useState<Record<number, number>>({});

  // Form state
  const [tunningCarro, setTunningCarro] = useState("0,00");
  const [temTunning, setTemTunning] = useState(false);
  const [taxaMod, setTaxaMod] = useState("140");
  const [valorConcerto, setValorConcerto] = useState("0,00");
  const [taxaCarlos, setTaxaCarlos] = useState("5");
  const [concertoManuallyEdited, setConcertoManuallyEdited] = useState(false);
  const [history, setHistory] = useState<Array<{
    id: string;
    timestamp: string;
    baseTotal: number;
    totalFinal: number;
    lucro: number;
    sobrou: number;
    taxaCarlos: number;
  }>>([]);

  // Events state
  const [currentTab, setCurrentTab] = useState<'calculadora' | 'eventos'>('calculadora');
  const [events, setEvents] = useState<Array<{
    id: string;
    tipo: 'encontro' | 'corrida_organizada' | 'corrida_ilegal' | 'personalizado';
    nome: string;
    data: string;
    local: string;
    organizador: string;
    descricao?: string;
  }>>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<{
    tipo: 'encontro' | 'corrida_organizada' | 'corrida_ilegal' | 'personalizado';
    nome: string;
    data: string;
    local: string;
    organizador: string;
    descricao: string;
  }>({
    tipo: 'encontro',
    nome: '',
    data: '',
    local: '',
    organizador: '',
    descricao: ''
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

  // Load events from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('overspeed_events');
      if (saved) setEvents(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  // Sync valorConcerto with totalFinal unless manually edited
  useEffect(() => {
    if (!concertoManuallyEdited) {
      setValorConcerto(fmt(totalFinal));
    }
  }, [totalFinal, concertoManuallyEdited]);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('overspeed_history');
      if (saved) setHistory(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  const saveToHistory = () => {
    const newEntry = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString('pt-BR'),
      baseTotal,
      totalFinal,
      lucro,
      sobrou,
      taxaCarlos: Number(taxaCarlos),
    };
    const updated = [newEntry, ...history].slice(0, 10); // Keep last 10
    setHistory(updated);
    try {
      localStorage.setItem('overspeed_history', JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  const exportToPDF = () => {
    const doc = `
OVERSPEED - CALCULADORA DE REPASSE & TUNING
${'='.repeat(50)}

Data: ${new Date().toLocaleString('pt-BR')}

--- RESUMO DO CÁLCULO ---
Valor Base (Serviços): R$ ${fmt(baseTotal)}
Taxa de Modificação: ${taxaMod}%
Total a Cobrar: R$ ${fmt(totalFinal)}

--- REPASSE ---
Valor do Concerto: R$ ${fmt(concerto)}
Taxa do Carlos: ${taxaCarlos}%
Lucro do Carlos: R$ ${fmt(lucro)}
Total que Sobrou: R$ ${fmt(sobrou)}

${'='.repeat(50)}
Gerado em ${new Date().toLocaleString('pt-BR')}
    `;
    const blob = new Blob([doc], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR').replace(/\//g, '-');
    const timeStr = now.toLocaleTimeString('pt-BR').replace(/:/g, '-');
    a.download = `NF_${dateStr}_${timeStr}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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
    const validQty = Math.max(0, qty);
    setQuantities((prev) => ({
      ...prev,
      [idx]: validQty,
    }));
    if (validQty > 0 && !selected.has(idx)) {
      setSelected((prev) => new Map(prev).set(idx, validQty));
    } else if (validQty === 0 && selected.has(idx)) {
      setSelected((prev) => {
        const next = new Map(prev);
        next.delete(idx);
        return next;
      });
    } else if (validQty > 0) {
      setSelected((prev) => new Map(prev).set(idx, validQty));
    }
  };

  const handleEditPencil = () => {
    if (editMode) return;
    let storedPin: string | null = null;
    try {
      storedPin = localStorage.getItem(PIN_KEY);
    } catch {
      /* ignore */
    }

    if (!storedPin) {
      const newPin = prompt(
        "Crie uma senha para proteger a edição dos valores da tabela:"
      );
      if (!newPin) return;
      try {
        localStorage.setItem(PIN_KEY, newPin);
      } catch {
        /* ignore */
      }
      alert(
        "Senha criada! Guarde-a — ela será pedida toda vez que você quiser editar os valores."
      );
      storedPin = newPin;
    }

    const attempt = prompt("Digite a senha para editar os valores:");
    if (attempt === null) return;
    if (attempt !== storedPin) {
      alert("Senha incorreta.");
      return;
    }

    // Initialize edit values from current services
    const ev: Record<number, { max: number; min: number }> = {};
    services.forEach((s: { max: number; min: number }, idx: number) => {
      ev[idx] = { max: s.max, min: s.min };
    });
    setEditValues(ev);
    setEditMode(true);
  };

  const handleSaveEdits = () => {
    const updated = services.map(
      (s: { nome: string; max: number; min: number }, idx: number) => ({
        ...s,
        max: editValues[idx]?.max ?? s.max,
        min: editValues[idx]?.min ?? s.min,
      })
    );
    setServices(updated);
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
    setEditMode(false);
    setEditValues({});
  };

  const handleCancelEdits = () => {
    setEditMode(false);
    setEditValues({});
  };

  const handleTunningToggle = (on: boolean) => {
    setTemTunning(on);
    if (!on) {
      setTunningCarro("0,00");
    }
  };

  const handleTunningBlur = () => {
    setTunningCarro(fmt(parseBR(tunningCarro)));
  };

  const handleConcertoBlur = () => {
    setValorConcerto(fmt(parseBR(valorConcerto)));
  };

  const saveEvent = () => {
    if (!eventForm.nome || !eventForm.data || !eventForm.local || !eventForm.organizador) {
      alert('Preencha todos os campos obrigatórios!');
      return;
    }

    let updated;
    if (editingEvent) {
      updated = events.map((e) => e.id === editingEvent ? { ...e, ...eventForm } : e);
    } else {
      updated = [...events, { id: Date.now().toString(), ...eventForm }];
    }

    setEvents(updated);
    try {
      localStorage.setItem('overspeed_events', JSON.stringify(updated));
    } catch { }

    setEventForm({ tipo: 'encontro', nome: '', data: '', local: '', organizador: '', descricao: '' });
    setShowEventForm(false);
    setEditingEvent(null);
  };

  const deleteEvent = (id: string) => {
    const updated = events.filter((e) => e.id !== id);
    setEvents(updated);
    try {
      localStorage.setItem('overspeed_events', JSON.stringify(updated));
    } catch { }
  };

  const startEditEvent = (event: typeof events[0]) => {
    setEventForm({
      tipo: event.tipo as 'encontro' | 'corrida_organizada' | 'corrida_ilegal' | 'personalizado',
      nome: event.nome,
      data: event.data,
      local: event.local,
      organizador: event.organizador,
      descricao: event.descricao || ''
    });
    setEditingEvent(event.id);
    setShowEventForm(true);
  };

  return (
    <div className="overspeed-body">
      <div className="overspeed-wrap">
        {/* HEADER */}
        <div className="overspeed-head">
          <h1>OVERSPEED</h1>
          <p>Calculadora de Repasse &amp; Tuning</p>
        </div>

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
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>
        <div className="card">
          <div className="services">
            {services.map(
              (
                s: { nome: string; max: number; min: number },
                idx: number
              ) => {
                const qty = quantities[idx] || (selected.has(idx) ? 1 : 0);
                return (
                  <div
                    key={idx}
                    className={`svc${selected.has(idx) ? " active" : ""}${
                      editMode ? " editing" : ""
                    }`}
                  >
                    {editMode ? (
                      <>
                        <b>{s.nome}</b>
                        <div className="svc-edit-row">
                          Max R$ <input
                            type="number"
                            step="1"
                            value={editValues[idx]?.max ?? s.max}
                            onChange={(e) =>
                              setEditValues((prev) => ({
                                ...prev,
                                [idx]: {
                                  max: Number(e.target.value) || 0,
                                  min: prev[idx]?.min ?? s.min,
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="svc-edit-row">
                          Min R$ <input
                            type="number"
                            step="1"
                            value={editValues[idx]?.min ?? s.min}
                            onChange={(e) =>
                              setEditValues((prev) => ({
                                ...prev,
                                [idx]: {
                                  max: prev[idx]?.max ?? s.max,
                                  min: Number(e.target.value) || 0,
                                },
                              }))
                            }
                          />
                        </div>
                        {s.nome === "Reboque" && (
                          <div className="svc-edit-note">
                            (Quantidade em KM)
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <b>{s.nome}</b>
                        <span className="range">
                          Max <em>R$ {fmt(s.max)}</em> · Min R$ {fmt(s.min)}
                        </span>
                        <div className="qty-input-row">
                          <label className="qty-label">{s.nome === "Reboque" ? "KM Qtd:" : "Qtd:"}</label>
                          <input
                            type="number"
                            className="qty-input"
                            min="0"
                            step="1"
                            value={qty}
                            onChange={(e) =>
                              updateQuantity(idx, Number(e.target.value))
                            }
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </>
                    )}
                  </div>
                );
              }
            )}
          </div>
          {editMode && (
            <div className="edit-bar" style={{ display: "flex" }}>
              <span className="edit-tag">MODO EDIÇÃO</span>
              <button
                className="edit-btn save"
                onClick={handleSaveEdits}
              >
                Salvar
              </button>
              <button
                className="edit-btn cancel"
                onClick={handleCancelEdits}
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {/* SECTION 2 — Tuning */}
        <div className="sec-label">
          <span className="n">2</span>Tuning — Total a Cobrar
        </div>
        <div className="card">
          <div className="row">
            <div className="field">
              <label className="overspeed-label">
                Preço Base do Serviço{" "}
                <span className="hint">
                  (soma dos serviços marcados)
                </span>
              </label>
              <div className="inputbox">
                <input
                  type="text"
                  className="overspeed-input"
                  inputMode="decimal"
                  value={fmt(somaServicos)}
                  readOnly
                />
                <span className="suffix">R$</span>
              </div>
            </div>
            <div className="field">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={temTunning}
                  onChange={(e) => handleTunningToggle(e.target.checked)}
                />
                Houve Tunning de Carro?
              </label>
              <div className="inputbox">
                <input
                  type="text"
                  className="overspeed-input"
                  inputMode="decimal"
                  value={tunningCarro}
                  disabled={!temTunning}
                  onChange={(e) => setTunningCarro(e.target.value)}
                  onBlur={handleTunningBlur}
                />
                <span className="suffix">R$</span>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="stat base" style={{ flex: 1 }}>
              <div className="k">
                Valor do Concerto (Serviços + Tunning)
              </div>
              <div className="v">R$ {fmt(baseTotal)}</div>
            </div>
          </div>

          <div className="row">
            <div className="field">
              <label className="overspeed-label">
                Taxa de Modificação{" "}
                <span className="hint">(margem de lucro)</span>
              </label>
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

        {/* ARROW */}
        <div className="arrow-row">
          <div className="line"></div> vai para valor do concerto{" "}
          <div className="line"></div>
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
                  inputMode="decimal"
                  value={valorConcerto}
                  onChange={(e) => {
                    setConcertoManuallyEdited(true);
                    setValorConcerto(e.target.value);
                  }}
                  onBlur={handleConcertoBlur}
                />
                <span className="suffix">R$</span>
              </div>
            </div>
          </div>

          <div className="results">
            <div className="stat lucro">
              <div className="k">Lucro do Carlos</div>
              <div className="v">R$ {fmt(lucro)}</div>
            </div>
            <div className="stat sobrou">
              <div className="k">Total que Sobrou</div>
              <div className="v">R$ {fmt(sobrou)}</div>
            </div>
          </div>

          <div className="speedometers-container">
            <div className="speedometer-wrap">
              <SpeedometerSVG value={lucro} maxValue={500000} label="Lucro do Carlos" />
            </div>
            <div className="speedometer-wrap">
              <SpeedometerSVG value={totalFinal} maxValue={900000} label="Total a Cobrar" />
            </div>
          </div>

          <div className="gauge-wrap">
            <GaugeSVG pct={Number(taxaCarlos)} />
            <div className="gauge-caption">
              Taxa do Carlos aplicada
            </div>
            <div className="gauge-value">{Number(taxaCarlos)}%</div>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={saveToHistory}
            style={{
              background: '#00c2ff',
              color: '#0b0e13',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 'bold',
              letterSpacing: '0.5px',
              transition: 'all 0.2s',
              textTransform: 'uppercase'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            💾 Salvar no Histórico
          </button>
          <button
            onClick={exportToPDF}
            style={{
              background: '#3ddc84',
              color: '#0b0e13',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 'bold',
              letterSpacing: '0.5px',
              transition: 'all 0.2s',
              textTransform: 'uppercase'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            📄 Exportar para Arquivo
          </button>
        </div>

        {/* HISTORY */}
        {history.length > 0 && (
          <div style={{
            background: 'linear-gradient(180deg, var(--panel-2), var(--panel))',
            border: '1px solid var(--line)',
            borderRadius: '14px',
            padding: '20px',
            marginBottom: '20px'
          }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 'bold',
              letterSpacing: '1.5px',
              textTransform: 'uppercase',
              color: '#ffffff',
              marginBottom: '12px'
            }}>
              📋 Últimos Cálculos
            </div>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              maxHeight: '300px',
              overflowY: 'auto'
            }}>
              {history.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    background: 'rgba(0,194,255,0.05)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                    padding: '10px',
                    fontSize: '11px',
                    color: '#7c8798',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => {
                    setValorConcerto(fmt(entry.totalFinal));
                    setConcertoManuallyEdited(true);
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,194,255,0.1)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,194,255,0.05)')}
                >
                  <div style={{ color: '#00c2ff', fontWeight: 'bold', marginBottom: '4px' }}>
                    {entry.timestamp}
                  </div>
                  <div>Total: R$ {fmt(entry.totalFinal)} | Lucro: R$ {fmt(entry.lucro)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BUTTON TO EVENTOS TAB */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '20px'
        }}>
          <button
            onClick={() => setCurrentTab('eventos')}
            style={{
              background: '#3ddc84',
              color: '#0b0e13',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 24px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 'bold',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            🏁 Eventos
          </button>
        </div>

        {/* EVENTOS TAB CONTENT */}
        {currentTab === 'eventos' && (
          <>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <div style={{
                fontSize: '12px',
                fontWeight: 'bold',
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                color: '#ffffff'
              }}>
                🏁 Gerenciador de Eventos
              </div>
              <button
                onClick={() => setCurrentTab('calculadora')}
                style={{
                  background: '#00c2ff',
                  color: '#0b0e13',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
              >
                ← Voltar
              </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <button
                onClick={() => {
                  setShowEventForm(!showEventForm);
                  if (showEventForm) {
                    setEditingEvent(null);
                    setEventForm({ tipo: 'encontro', nome: '', data: '', local: '', organizador: '', descricao: '' });
                  }
                }}
                style={{
                  background: '#00c2ff',
                  color: '#0b0e13',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
              >
                {showEventForm ? '❌ Cancelar' : '➕ Novo Evento'}
              </button>
            </div>

            {showEventForm && (
              <div style={{
                background: 'linear-gradient(180deg, var(--panel-2), var(--panel))',
                border: '1px solid var(--line)',
                borderRadius: '14px',
                padding: '20px',
                marginBottom: '20px'
              }}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tipo de Evento</label>
                  <select
                    value={eventForm.tipo}
                    onChange={(e) => setEventForm({ ...eventForm, tipo: e.target.value as any })}
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      fontWeight: 'bold',
                      marginTop: '8px'
                    }}
                  >
                    <option value="encontro">🚗 Encontro de Carro e Moto</option>
                    <option value="corrida_organizada">🏁 Corrida Organizada</option>
                    <option value="corrida_ilegal">⚡ Corrida Ilegal</option>
                    <option value="personalizado">✨ Evento Personalizado</option>
                  </select>
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Nome do Evento</label>
                  <input
                    type="text"
                    value={eventForm.nome}
                    onChange={(e) => setEventForm({ ...eventForm, nome: e.target.value })}
                    placeholder="Ex: Encontro no Pier"
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      marginTop: '8px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Data do Evento</label>
                  <input
                    type="datetime-local"
                    value={eventForm.data}
                    onChange={(e) => setEventForm({ ...eventForm, data: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      marginTop: '8px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Local (Mapa GTA V)</label>
                  <input
                    type="text"
                    value={eventForm.local}
                    onChange={(e) => setEventForm({ ...eventForm, local: e.target.value })}
                    placeholder="Ex: Pier, Vinewood, Pillbox Hill"
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      marginTop: '8px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Organizador</label>
                  <input
                    type="text"
                    value={eventForm.organizador}
                    onChange={(e) => setEventForm({ ...eventForm, organizador: e.target.value })}
                    placeholder="Ex: Carlos"
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      marginTop: '8px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Descrição (Opcional)</label>
                  <textarea
                    value={eventForm.descricao}
                    onChange={(e) => setEventForm({ ...eventForm, descricao: e.target.value })}
                    placeholder="Detalhes adicionais sobre o evento"
                    style={{
                      width: '100%',
                      background: 'rgba(0,194,255,0.1)',
                      border: '1px solid var(--line)',
                      color: '#fff',
                      borderRadius: '8px',
                      padding: '10px',
                      fontSize: '13px',
                      marginTop: '8px',
                      minHeight: '80px',
                      fontFamily: 'inherit',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <button
                  onClick={saveEvent}
                  style={{
                    background: '#3ddc84',
                    color: '#0b0e13',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px 20px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase',
                    transition: 'all 0.2s',
                    width: '100%'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
                >
                  {editingEvent ? '✏️ Atualizar Evento' : '✅ Criar Evento'}
                </button>
              </div>
            )}

            {/* EVENTS LIST */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '15px'
            }}>
              {events.map((event) => (
                <div
                  key={event.id}
                  style={{
                    background: 'linear-gradient(180deg, var(--panel-2), var(--panel))',
                    border: '1px solid var(--line)',
                    borderRadius: '14px',
                    padding: '15px',
                    position: 'relative'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start',
                    marginBottom: '10px'
                  }}>
                    <div>
                      <div style={{
                        fontSize: '12px',
                        fontWeight: 'bold',
                        letterSpacing: '1px',
                        textTransform: 'uppercase',
                        color: '#00c2ff',
                        marginBottom: '4px'
                      }}>
                        {event.tipo === 'encontro' ? '🚗 Encontro' : event.tipo === 'corrida_organizada' ? '🏁 Corrida Organizada' : event.tipo === 'corrida_ilegal' ? '⚡ Corrida Ilegal' : '✨ Personalizado'}
                      </div>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: 'bold',
                        color: '#ffffff',
                        marginBottom: '8px'
                      }}>
                        {event.nome}
                      </div>
                    </div>
                    <button
                      onClick={() => startEditEvent(event)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#00c2ff',
                        cursor: 'pointer',
                        fontSize: '16px',
                        padding: '4px 8px'
                      }}
                      title="Editar evento"
                    >
                      ✏️
                    </button>
                  </div>

                  <div style={{ fontSize: '11px', color: '#7c8798', marginBottom: '8px' }}>
                    <div style={{ marginBottom: '4px' }}>
                      <strong>📅 Data:</strong> {new Date(event.data).toLocaleString('pt-BR')}
                    </div>
                    <div style={{ marginBottom: '4px' }}>
                      <strong>📍 Local:</strong> {event.local}
                    </div>
                    <div style={{ marginBottom: '4px' }}>
                      <strong>👤 Organizador:</strong> {event.organizador}
                    </div>
                    {event.descricao && (
                      <div style={{ marginBottom: '4px' }}>
                        <strong>📝 Descrição:</strong> {event.descricao}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => deleteEvent(event.id)}
                    style={{
                      background: 'rgba(255,0,0,0.1)',
                      border: '1px solid rgba(255,0,0,0.3)',
                      color: '#ff6b6b',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                      transition: 'all 0.2s',
                      width: '100%'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,0,0,0.2)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,0,0,0.1)')}
                  >
                    🗑️ Deletar
                  </button>
                </div>
              ))}
            </div>

            {events.length === 0 && !showEventForm && (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                color: '#7c8798',
                fontSize: '14px'
              }}>
                Nenhum evento criado ainda. Clique em "➕ Novo Evento" para começar!
              </div>
            )}
          </>
        )}

        <footer className="overspeed-footer">
          OverSpeed &middot; painel de repasse gerado a partir da planilha
          Calculadora RP
        </footer>
      </div>
    </div>
  );
}
