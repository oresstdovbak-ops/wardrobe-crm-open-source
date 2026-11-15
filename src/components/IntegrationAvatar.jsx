import { useState } from "react";

// Фото профілю Instagram буває недоступне (короткочасні/протерміновані посилання від Meta) —
// без цього браузер показує "зламану картинку" замість акуратної іконки-заглушки.
export function IntegrationAvatar({ url, fallback }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return fallback;
  return (
    <img
      src={url}
      alt=""
      style={{ width: 32, height: 32, borderRadius: 8, objectFit: "cover" }}
      onError={() => setFailed(true)}
    />
  );
}
