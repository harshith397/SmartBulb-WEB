import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMQTT } from "../context/MQTTContext";
import type { ControlMode } from "../context/MQTTContext";
import { Theme } from "../constants/theme";

// ── AQI status helpers ──────────────────────────────────────────

function getAqiColor(airQuality: string): string {
  switch (airQuality) {
    case "GOOD":       return Theme.sensors.pm25;
    case "MODERATE":   return "#FBBF24";
    case "POOR":       return "#F97316";
    case "DANGEROUS":  return Theme.light.error;
    case "SMOKE ALARM":return Theme.light.error;
    default:           return Theme.sensors.pm25;
  }
}

const LIGHT_COLORS = [
  { label: "White",       value: "255,255,255" },
  { label: "Light Warm",  value: "255,160,60"  },
  { label: "Cool Warm",   value: "255,210,140" },
  { label: "Red",         value: "255,0,0"     },
  { label: "Green",       value: "0,255,0"     },
  { label: "Blue",        value: "0,0,255"     },
  { label: "Cyan",        value: "0,255,255"   },
  { label: "Neon Purple", value: "128,0,255"   },
  { label: "Cool White",  value: "200,220,255" },
  { label: "Deep Blue",   value: "0,0,139"     },
  { label: "Hot Pink",    value: "255,0,127"   },
];

// ── Sub-components ──────────────────────────────────────────────

function AQICard({
  pm1, pm25, pm10, airQuality, rgbColor,
  temperature, humidity, lux, gasValue, wifiRSSI,
}: {
  pm1: number; pm25: number; pm10: number;
  airQuality: string; rgbColor: string;
  temperature: number; humidity: number;
  lux: number; gasValue: number; wifiRSSI: number;
}) {
  const [blinkOn, setBlinkOn] = useState(true);
  const aqiColor = getAqiColor(airQuality);
  const isSmokeAlarm = airQuality === "SMOKE ALARM";
  const gasColor = gasValue > 1800 ? "var(--error)" : Theme.sensors.pm25;

  useEffect(() => {
    if (!isSmokeAlarm) { setBlinkOn(true); return; }
    const t = setInterval(() => setBlinkOn((p) => !p), 250);
    return () => clearInterval(t);
  }, [isSmokeAlarm]);

  const ringDotColor = isSmokeAlarm
    ? (blinkOn ? "#FF0000" : "transparent")
    : rgbColor;

  return (
    <div style={{ ...s.card, marginBottom: "var(--spacing-m)" }}>
      {/* Header row */}
      <div style={s.rowBetween}>
        <div style={s.rowGap6}>
          <span style={{ color: aqiColor, fontSize: 18 }}>🍃</span>
          <span style={s.cardTitle}>Air Quality</span>
        </div>
        <div style={s.rowGap6}>
          {/* AQI chip */}
          <span style={{ ...s.chip, background: aqiColor + "18", border: `1px solid ${aqiColor}40`, color: aqiColor }}>
            {airQuality}
          </span>
          {/* WiFi chip */}
          <span style={{ ...s.chip, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
            📶 {wifiRSSI} dBm
          </span>
          {/* Ring dot chip */}
          <span style={{ ...s.chip, background: "var(--bg)", border: `1px solid ${isSmokeAlarm && blinkOn ? "#FF0000" : "var(--border)"}`, gap: 6 }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: ringDotColor, display: "inline-block", flexShrink: 0 }} />
            <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 700 }}>Ring</span>
          </span>
        </div>
      </div>

      {/* PM hero row */}
      <div style={s.pmRow}>
        <div style={s.pmBlock}>
          <span style={s.pmValue}>{pm1}</span>
          <span style={s.pmLabel}>PM 1.0</span>
          <span style={s.pmUnit}>μg/m³</span>
        </div>
        <div style={s.pmDivider} />
        <div style={s.pmBlock}>
          <span style={{ ...s.pmValueHero, color: aqiColor }}>{pm25}</span>
          <span style={s.pmLabel}>PM 2.5</span>
          <span style={s.pmUnit}>μg/m³</span>
        </div>
        <div style={s.pmDivider} />
        <div style={s.pmBlock}>
          <span style={s.pmValue}>{pm10}</span>
          <span style={s.pmLabel}>PM 10</span>
          <span style={s.pmUnit}>μg/m³</span>
        </div>
      </div>

      {/* Sensor 2x2 grid */}
      <div style={s.sensorGrid}>
        <div style={s.sensorRow}>
          <SensorCell icon="🌡️" label="Temp"     value={temperature.toFixed(2)} unit="°C" color={Theme.sensors.temp} />
          <div style={s.sensorDividerV} />
          <SensorCell icon="💧" label="Humidity" value={humidity.toFixed(2)}    unit="%"  color={Theme.sensors.humidity} />
        </div>
        <div style={s.sensorDividerH} />
        <div style={s.sensorRow}>
          <SensorCell icon="☀️" label="Lux"      value={Math.round(lux)}        unit="lx" color={Theme.sensors.ledActive} />
          <div style={s.sensorDividerV} />
          <SensorCell icon="☁️" label="Gas"      value={gasValue}               unit="raw" color={gasColor} />
        </div>
      </div>
    </div>
  );
}

function SensorCell({ icon, label, value, unit, color }: {
  icon: string; label: string; value: string | number; unit: string; color: string;
}) {
  return (
    <div style={s.sensorBlock}>
      <div style={s.rowGap6}>
        <span>{icon}</span>
        <span style={{ color: "var(--text-secondary)", fontSize: 12, fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 3, marginTop: 4 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)" }}>{value}</span>
        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{unit}</span>
      </div>
    </div>
  );
}

function ControlCard({
  title, currentMode, isActive, icon, activeColor, onModeChange,
}: {
  title: string; currentMode: ControlMode; isActive: boolean;
  icon: string; activeColor: string; onModeChange: (m: ControlMode) => void;
}) {
  const label = currentMode === "1" ? "Manual On" : currentMode === "0" ? "Manual Off" : "Auto";
  const modes: { label: string; value: ControlMode }[] = [
    { label: "Off",  value: "0" },
    { label: "On",   value: "1" },
    { label: "Auto", value: "2" },
  ];

  return (
    <div style={{
      ...s.card,
      borderColor: isActive ? activeColor : "var(--border)",
      marginBottom: "var(--spacing-m)",
    }}>
      <div style={s.rowBetween}>
        <div style={s.rowGap6}>
          <span style={{ fontSize: 28, lineHeight: 1 }}>{icon}</span>
          <div>
            <div style={s.cardTitle}>{title}</div>
            <div style={{ fontSize: 13, color: isActive ? activeColor : "var(--text-secondary)", marginTop: 2 }}>
              {label}
            </div>
          </div>
        </div>
        <div style={{
          width: 10, height: 10, borderRadius: "50%",
          background: isActive ? activeColor : "var(--border)",
          flexShrink: 0,
        }} />
      </div>

      {/* Segmented control */}
      <div style={s.segmented}>
        {modes.map((m) => (
          <button
            key={m.value}
            onClick={() => onModeChange(m.value)}
            style={{
              ...s.segBtn,
              background: currentMode === m.value ? activeColor : "transparent",
              color: currentMode === m.value ? "#fff" : "var(--text-secondary)",
              fontWeight: 700,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Main page ───────────────────────────────────────────────────

export default function DevicePage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const { isConnected, devices, publishMode, publishRaw } = useMQTT();

  const device = deviceId ? devices[deviceId] : undefined;

  if (!isConnected) {
    return (
      <div style={{ ...s.page, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ color: "var(--text-secondary)" }}>Connecting...</span>
      </div>
    );
  }

  if (!device) {
    return (
      <div style={s.page}>
        <div style={s.emptyBox}>
          <p style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Device not found</p>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 20 }}>
            This device has not published presence data yet, or it is no longer in the registry.
          </p>
          <button onClick={() => navigate("/")} style={s.backBtn}>Back to devices</button>
        </div>
      </div>
    );
  }

  const liveBulbColor =
    device.lightState &&
    device.telemetry.bulbColor !== "none" &&
    device.telemetry.bulbColor !== "rgb(255,255,255)"
      ? device.telemetry.bulbColor
      : Theme.sensors.ledActive;

  const statusColor = device.status === "online" ? Theme.sensors.pm25 : Theme.light.error;

  return (
    <div style={s.page}>
      {/* Back */}
      <button onClick={() => navigate("/")} style={s.backRow}>
        ‹ Back
      </button>

      {/* Device header */}
      <div style={{ marginBottom: "var(--spacing-m)" }}>
        <div style={s.rowBetween}>
          <span style={s.deviceName}>{device.name}</span>
          <span style={{
            ...s.statusPill,
            background: statusColor + "20",
            color: statusColor,
          }}>
            {device.status}
          </span>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{device.deviceId}</div>
      </div>

      {/* AQI card */}
      <AQICard
        pm1={device.telemetry.pm1}
        pm25={device.telemetry.pm25}
        pm10={device.telemetry.pm10}
        airQuality={device.telemetry.airQuality}
        rgbColor={device.telemetry.rgbColor}
        temperature={device.telemetry.temperature}
        humidity={device.telemetry.humidity}
        lux={device.telemetry.lux}
        gasValue={device.telemetry.gasValue}
        wifiRSSI={device.telemetry.wifiRSSI}
      />

      {/* Light control */}
      <ControlCard
        title="Light"
        currentMode={device.lightMode}
        isActive={device.lightState}
        icon="💡"
        activeColor={liveBulbColor}
        onModeChange={(mode) => publishMode(deviceId!, "light", mode)}
      />

      {/* Light presets */}
      <div style={{ ...s.card, marginBottom: "var(--spacing-m)" }}>
        <span style={s.cardTitle}>Light Presets</span>

        <div style={{ marginTop: "var(--spacing-s)" }}>
          <span style={s.panelLabel}>BRIGHTNESS · {device.lightBrightness}</span>
          <input
            type="range"
            min={0}
            max={255}
            step={1}
            defaultValue={device.lightBrightness}
            style={{ width: "100%", accentColor: liveBulbColor, marginTop: 8, marginBottom: 16 }}
            onMouseUp={(e) => publishRaw(deviceId!, "light/brightness/set", e.currentTarget.value)}
            onTouchEnd={(e) => publishRaw(deviceId!, "light/brightness/set", e.currentTarget.value)}
          />
        </div>

        <span style={s.panelLabel}>COLOR</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {LIGHT_COLORS.map((opt) => (
            <button
              key={opt.value}
              title={opt.label}
              onClick={() => publishRaw(deviceId!, "light/color/set", opt.value)}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: `rgb(${opt.value})`,
                border: device.telemetry.bulbColor === `rgb(${opt.value})`
                  ? "2.5px solid var(--text-primary)"
                  : opt.value === "255,255,255"
                  ? "1.5px solid var(--border)"
                  : "1.5px solid transparent",
                cursor: "pointer",
              }}
            />
          ))}
        </div>
      </div>

      {/* Ionizer control */}
      <ControlCard
        title="Ionizer"
        currentMode={device.ionizerMode}
        isActive={device.telemetry.ionizerOn}
        icon="⚡"
        activeColor={Theme.sensors.ionizer}
        onModeChange={(mode) => publishMode(deviceId!, "ionizer", mode)}
      />
    </div>
  );
}

// ── Styles ──────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page: {
    padding: "var(--spacing-m)",
    paddingTop: "env(safe-area-inset-top, 16px)",
  },
  card: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-card)",
    padding: "var(--spacing-m)",
    display: "flex",
    flexDirection: "column",
    gap: "var(--spacing-m)",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "var(--text-primary)",
  },
  chip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    padding: "6px 8px",
    borderRadius: "var(--radius-round)",
    fontSize: 12,
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  rowBetween: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  rowGap6: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  pmRow: {
    display: "flex",
    background: "var(--bg)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-btn)",
    overflow: "hidden",
  },
  pmBlock: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "12px 0",
    gap: 2,
  },
  pmValue: {
    fontSize: 28,
    fontWeight: 700,
    color: "var(--text-primary)",
  },
  pmValueHero: {
    fontSize: 36,
    fontWeight: 700,
  },
  pmLabel: {
    fontSize: 11,
    fontWeight: 700,
    color: "var(--text-secondary)",
    letterSpacing: 0.4,
  },
  pmUnit: {
    fontSize: 10,
    color: "var(--text-secondary)",
  },
  pmDivider: {
    width: 1,
    background: "var(--border)",
    margin: "8px 0",
  },
  sensorGrid: {
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-btn)",
    overflow: "hidden",
  },
  sensorRow: {
    display: "flex",
  },
  sensorBlock: {
    flex: 1,
    padding: "var(--spacing-s)",
  },
  sensorDividerV: {
    width: 1,
    background: "var(--border)",
    margin: "var(--spacing-s) 0",
  },
  sensorDividerH: {
    height: 1,
    background: "var(--border)",
  },
  segmented: {
    display: "flex",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-btn)",
    overflow: "hidden",
    background: "var(--bg)",
  },
  segBtn: {
    flex: 1,
    padding: "12px 0",
    fontSize: 14,
    cursor: "pointer",
    border: "none",
    fontFamily: "inherit",
  },
  backRow: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    color: "var(--primary)",
    fontSize: 14,
    fontWeight: 700,
    marginBottom: "var(--spacing-l)",
    cursor: "pointer",
    background: "none",
    border: "none",
    padding: 0,
    fontFamily: "inherit",
    paddingTop: "var(--spacing-m)",
  },
  deviceName: {
    fontSize: 24,
    fontWeight: 700,
    color: "var(--text-primary)",
  },
  statusPill: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "capitalize",
    padding: "3px 8px",
    borderRadius: "var(--radius-round)",
  },
  panelLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: "var(--text-secondary)",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    display: "block",
  },
  emptyBox: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-card)",
    padding: "var(--spacing-l)",
    marginTop: "var(--spacing-l)",
    color: "var(--text-primary)",
  },
  backBtn: {
    background: "var(--primary)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius-btn)",
    padding: "12px 16px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    fontFamily: "inherit",
  },
};