import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Поле пароля з кнопкою-"оком" для показу/приховання введеного тексту.
export function PasswordInput({ className, style, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: "relative", width: "100%", ...style }}>
      <input
        {...inputProps}
        type={visible ? "text" : "password"}
        className={className}
        style={{ width: "100%", paddingRight: 34, boxSizing: "border-box", margin: 0 }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
        style={{
          position: "absolute",
          right: 8,
          top: 0,
          bottom: 0,
          margin: "auto 0",
          height: 16,
          background: "none",
          border: "none",
          padding: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          lineHeight: 1,
          color: "var(--text-faint, #868C7C)",
          cursor: "pointer",
        }}
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}
