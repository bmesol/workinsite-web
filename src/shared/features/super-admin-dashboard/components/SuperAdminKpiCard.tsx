import type { ReactNode } from "react";
import { iconBubbleBg } from "../utils/superAdminColors";

type Props = {
  label: string;
  value: string | number;
  subtitle?: string;
  bg: string;
  fg: string;
  icon: ReactNode;
};

const SuperAdminKpiCard = ({ label, value, subtitle, bg, fg, icon }: Props) => {
  const isRupee = typeof value === "string" && value.startsWith("₹");
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        borderRadius: 12,
        border: `1px solid ${iconBubbleBg(fg)}`,
        padding: "12px",
        background: bg,
        minWidth: 0,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: iconBubbleBg(fg),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: fg,
        }}
      >
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: "var(--font-xs)", fontWeight: 600, color: fg }}>
          {label}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: isRupee ? "var(--font-md)" : "var(--font-xl)",
            fontWeight: 700,
            color: "#1e293b",
            lineHeight: 1.2,
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {value}
        </p>
        {subtitle && (
          <p style={{ margin: 0, fontSize: "var(--font-xs)", color: `${fg}b3` }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

export default SuperAdminKpiCard;
