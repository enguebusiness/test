/**
 * Helpers partagés pour le rendu email des extensions custom.
 * Utilisés par MailyExtended dans maily-render.ts.
 * Email-safe : table-based layout, pas de flexbox/grid.
 */
import React from "react";

export function emailTable(
  children: React.ReactNode,
  style?: React.CSSProperties
): React.ReactElement {
  return (
    <table
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      role="presentation"
      style={{ borderCollapse: "collapse", width: "100%", ...style }}
    >
      <tbody>{children}</tbody>
    </table>
  );
}

export function emailRow(children: React.ReactNode): React.ReactElement {
  return <tr>{children}</tr>;
}

export function emailCell(
  children: React.ReactNode,
  style?: React.CSSProperties
): React.ReactElement {
  return <td style={style}>{children}</td>;
}

/** Barre de progression email-compatible via table */
export function progressBarEmail(
  current: number,
  max: number,
  color: string,
  trackColor = "#E5E5EA"
): React.ReactElement {
  const pct = Math.min(100, Math.max(0, Math.round((current / max) * 100)));
  const filled = pct;
  const empty = 100 - pct;
  return (
    <table
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      role="presentation"
      style={{ borderCollapse: "collapse", borderRadius: "999px", overflow: "hidden" }}
    >
      <tbody>
        <tr>
          {filled > 0 && (
            <td
              width={`${filled}%`}
              style={{
                backgroundColor: color,
                height: "10px",
                borderRadius: filled === 100 ? "999px" : "999px 0 0 999px",
              }}
            />
          )}
          {empty > 0 && (
            <td
              width={`${empty}%`}
              style={{
                backgroundColor: trackColor,
                height: "10px",
                borderRadius: empty === 100 ? "999px" : "0 999px 999px 0",
              }}
            />
          )}
        </tr>
      </tbody>
    </table>
  );
}

/** Étoiles rating email-compatible */
export function starsEmail(count: number, color = "#FBBF24"): React.ReactElement {
  return (
    <span style={{ fontSize: "16px", letterSpacing: "2px", color }}>
      {"★".repeat(count)}{"☆".repeat(5 - count)}
    </span>
  );
}
