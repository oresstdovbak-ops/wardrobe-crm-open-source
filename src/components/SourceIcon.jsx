import { sourceMeta } from "../lib/sourceMeta.js";

export function SourceIcon({ source, size }) {
  const { Logo } = sourceMeta(source);
  return <Logo size={size} />;
}
