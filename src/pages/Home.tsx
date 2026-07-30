import { useNavigate } from "react-router-dom";
import { useMQTT } from "../context/MQTTContext";
import type { DeviceRecord } from "../context/MQTTContext";

export default function Home() {
  const { isConnected, devices } = useMQTT();
  const navigate = useNavigate();

  const deviceList: DeviceRecord[] = Object.values(devices);

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <h1 style={styles.title}>Arrow AQI</h1>
        <div style={{ ...styles.connDot, background: isConnected ? "var(--green)" : "var(--error)" }} />
      </div>

      {/* Connection state */}
      {!isConnected && (
        <p style={styles.subtitle}>Connecting to broker...</p>
      )}

      {/* Empty state — connected but no devices yet */}
      {isConnected && deviceList.length === 0 && (
        <div style={styles.emptyBox}>
          <p style={styles.emptyTitle}>No devices found</p>
          <p style={styles.emptyBody}>
            Waiting for devices to publish status. Make sure your device is powered on.
          </p>
        </div>
      )}

      {/* Device cards */}
      <div style={styles.list}>
        {deviceList.map((device) => (
          <button
            key={device.deviceId}
            style={styles.card}
            onClick={() => navigate(`/device/${device.deviceId}`)}
          >
            <div style={styles.cardLeft}>
              <span style={styles.deviceName}>{device.name}</span>
              <span style={styles.deviceId}>{device.deviceId}</span>
            </div>
            <div style={styles.cardRight}>
              <span
                style={{
                  ...styles.statusPill,
                  background: device.status === "online"
                    ? "rgba(52,199,89,0.12)"
                    : device.status === "offline"
                    ? "rgba(255,59,48,0.12)"
                    : "rgba(142,142,147,0.12)",
                  color: device.status === "online"
                    ? "var(--green)"
                    : device.status === "offline"
                    ? "var(--error)"
                    : "var(--text-secondary)",
                }}
              >
                {device.status}
              </span>
              {/* AQI quick-read */}
              {device.telemetry.airQuality !== "WAITING..." && (
                <span style={{ ...styles.aqiChip, color: "var(--text-secondary)" }}>
                  {device.telemetry.airQuality}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "var(--spacing-m)",
    paddingTop: "env(safe-area-inset-top, 16px)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "var(--spacing-l)",
    paddingTop: "var(--spacing-m)",
  },
  title: {
    fontSize: 28,
    fontWeight: 700,
    color: "var(--text-primary)",
  },
  connDot: {
    width: 10,
    height: 10,
    borderRadius: "var(--radius-round)",
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: 14,
    marginBottom: "var(--spacing-m)",
  },
  emptyBox: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-card)",
    padding: "var(--spacing-l)",
    marginTop: "var(--spacing-m)",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 8,
    color: "var(--text-primary)",
  },
  emptyBody: {
    fontSize: 13,
    color: "var(--text-secondary)",
    lineHeight: 1.5,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "var(--spacing-s)",
  },
  card: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-card)",
    padding: "var(--spacing-m)",
    width: "100%",
    textAlign: "left",
    gap: "var(--spacing-s)",
  },
  cardLeft: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  deviceName: {
    fontSize: 17,
    fontWeight: 700,
    color: "var(--text-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  deviceId: {
    fontSize: 12,
    color: "var(--text-secondary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  cardRight: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 4,
    flexShrink: 0,
  },
  statusPill: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "capitalize",
    padding: "3px 8px",
    borderRadius: "var(--radius-round)",
  },
  aqiChip: {
    fontSize: 11,
    fontWeight: 600,
  },
};