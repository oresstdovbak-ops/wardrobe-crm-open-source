import { X } from "lucide-react";

// Розмітка блоку PlatformImportModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; PlatformImportModal нічого не зберігає сам.
export function PlatformImportModal({
  applyPlatformImportToProducts, closePlatformImportModal, connectedTypes, linkingCandidateId,
  linkPlatformCandidateToProduct, platformImportApplying, platformImportApplyResult, platformImportLinkError,
  platformImportLinkLoading, platformImportLinkUrl, platformImportLoading, platformImportResult,
  platformImportSelection, publishPlatformCandidateToMarket, runPlatformImport, runPlatformImportFromLink,
  setPlatformCandidateField, setPlatformImportLinkUrl, t, togglePlatformImportSelection,
}) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
      onClick={closePlatformImportModal}
    >
      <div
        className="panel"
        style={{ width: 740, maxWidth: "100%", maxHeight: "85vh", overflowY: "auto", padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 13.5 }}>{t("Імпортувати з платформ")}</strong>
          <button className="icon-btn" title={t("Закрити")} onClick={closePlatformImportModal}>
            <X size={14} />
          </button>
        </div>

        <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
          {t("Обери підключені платформи — підтягнемо звідти товари/пости одним кліком, без ручної вставки посилань.")}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {[
            { key: "prom", label: "Prom" },
            { key: "instagram", label: "Instagram" },
            { key: "olx", label: "OLX" },
            { key: "kasta", label: "Kasta" },
          ].map(({ key, label }) => {
            const isConnected = connectedTypes.has(key);
            const isSelected = platformImportSelection.has(key);
            return (
              <label
                key={key}
                className="nav-item"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  border: "1px solid var(--border)",
                  opacity: isConnected ? 1 : 0.5,
                  cursor: isConnected ? "pointer" : "not-allowed",
                }}
                title={isConnected ? undefined : t("Не підключено — вкладка «Інтеграції»")}
              >
                <input
                  type="checkbox"
                  checked={isSelected && isConnected}
                  disabled={!isConnected}
                  onChange={() => togglePlatformImportSelection(key)}
                />
                {label}
                {!isConnected && (
                  <span style={{ fontSize: 11, color: "var(--text-faint)" }}>({t("не підключено")})</span>
                )}
              </label>
            );
          })}
        </div>

        <div
          className="nav-item"
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            opacity: platformImportLoading || [...platformImportSelection].every((p) => !connectedTypes.has(p)) ? 0.5 : 1,
            pointerEvents: platformImportLoading ? "none" : "auto",
          }}
          onClick={runPlatformImport}
        >
          {platformImportLoading ? t("Шукаю…") : t("Синхронізувати")}
        </div>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 8 }}>
            {t("Або встав посилання на Telegram-пост чи канал (t.me/…) — Telegram технічно не дає забрати всю історію заднім числом, тому не в списку платформ вище, але конкретний пост чи кілька останніх постів каналу так підтягнути можна.")}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="cost-input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="t.me/канал або t.me/канал/123"
              value={platformImportLinkUrl}
              disabled={platformImportLinkLoading}
              onChange={(e) => setPlatformImportLinkUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !platformImportLinkLoading && runPlatformImportFromLink()}
            />
            <div
              className="nav-item"
              style={{
                display: "inline-flex",
                border: "1px solid var(--border)",
                opacity: platformImportLinkLoading || !platformImportLinkUrl.trim() ? 0.5 : 1,
                pointerEvents: platformImportLinkLoading || !platformImportLinkUrl.trim() ? "none" : "auto",
              }}
              onClick={runPlatformImportFromLink}
            >
              {platformImportLinkLoading ? t("Шукаю…") : t("Додати за посиланням")}
            </div>
          </div>
          {platformImportLinkError && (
            <div style={{ fontSize: 12, color: "var(--red)", marginTop: 6 }}>{platformImportLinkError}</div>
          )}
        </div>

        {platformImportResult && Object.keys(platformImportResult.errors || {}).length > 0 && (
          <div style={{ marginTop: 14, fontSize: 12, color: "var(--red)" }}>
            {Object.entries(platformImportResult.errors).map(([platform, msg]) => (
              <div key={platform}>
                {platform}: {msg}
              </div>
            ))}
          </div>
        )}

        {platformImportResult && platformImportResult.candidates.length === 0 && (
          <div style={{ marginTop: 14, fontSize: 12.5, color: "var(--text-faint)" }}>
            {t("Нічого не знайдено на обраних платформах.")}
          </div>
        )}

        {platformImportResult && platformImportResult.candidates.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 340, overflowY: "auto" }}>
              {platformImportResult.candidates.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    padding: "8px 8px",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    // Уже в каталозі (normalizeName-збіг) — не додасться при кліку "Додати"
                    // нижче (ні тут на фронті, ні вдруге на бекенді), тож приглушуємо, щоб
                    // було видно, що це не омана: рядок показаний для інформації, не для дії.
                    opacity: c.alreadyInCatalog ? 0.55 : 1,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {c.imageUrl ? (
                      <img
                        src={c.imageUrl}
                        alt=""
                        style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4, flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 4,
                          flexShrink: 0,
                          background: "var(--panel-2)",
                        }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {c.name}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>
                        {c.platforms.join(", ")}
                        {c.alreadyInCatalog ? ` · ${t("вже в Товарах")}` : ""}
                      </div>
                    </div>
                    <div
                      className="nav-item"
                      style={{ display: "inline-flex", fontSize: 11.5, padding: "4px 8px", flexShrink: 0 }}
                      onClick={() => publishPlatformCandidateToMarket(c)}
                    >
                      {t("На Ринок")}
                    </div>
                    {/* "Зв'язати" — лише для кандидата, що вже є в Товарах (інакше нема з
                        чим зв'язувати) і прийшов із платформи, яка вміє зіставляти товар по
                        власному ID: Kasta (пуш складу) і Rozetka (зіставлення товару в
                        замовленні, щоб чистий прибуток рахувався по реальній собівартості,
                        а не по щойно заведеному з нуля товару) — без цього кроку відповідна
                        синхронізація не знає, у який лістинг на платформі писати/з яким
                        товаром звіряти. */}
                    {c.alreadyInCatalog &&
                      ["kasta", "rozetka"].map((platform) => {
                        const source = c.sources.find((s) => s.platform === platform && s.externalId);
                        if (!source) return null;
                        const alreadyLinked = (c.linkedPlatforms || []).includes(platform);
                        const platformLabel = platform === "kasta" ? "Kasta" : "Rozetka";
                        return (
                          <div
                            key={platform}
                            className="nav-item"
                            style={{
                              display: "inline-flex",
                              fontSize: 11.5,
                              padding: "4px 8px",
                              flexShrink: 0,
                              color: alreadyLinked ? "var(--green)" : undefined,
                              opacity: linkingCandidateId === c.id ? 0.5 : 1,
                              pointerEvents: linkingCandidateId === c.id || alreadyLinked ? "none" : "auto",
                            }}
                            title={t("Зв'язати цей товар із лістингом на {{platform}}, щоб «Синхронізувати склад» могла оновлювати саме його", { platform: platformLabel })}
                            onClick={() => linkPlatformCandidateToProduct(c, platform)}
                          >
                            {alreadyLinked
                              ? t("Зв'язано ✓")
                              : linkingCandidateId === c.id
                              ? t("Зв'язую…")
                              : t("Зв'язати з {{platform}}", { platform: platformLabel })}
                          </div>
                        );
                      })}
                  </div>
                  {/* Ціну для Prom/OLX/Instagram/Telegram бекенд уже підставив, де зміг
                      (реальні дані платформи чи розпарсена з тексту поста ціна) — тут лише
                      звірка/правка. Собівартість/дроп-ціну/залишок жодна платформа не
                      віддає — власник дописує їх сам тут же, перед підтвердженням. */}
                  <div style={{ display: "flex", gap: 6, paddingLeft: 44, flexWrap: "wrap" }}>
                    <input
                      className="cost-input"
                      type="number"
                      placeholder={t("Ціна")}
                      title={t("Ціна")}
                      style={{ width: 84 }}
                      value={c.price ?? ""}
                      onChange={(e) => setPlatformCandidateField(c.id, "price", e.target.value === "" ? null : Number(e.target.value))}
                    />
                    <input
                      className="cost-input"
                      type="number"
                      placeholder={t("Собівартість")}
                      title={t("Собівартість")}
                      style={{ width: 84 }}
                      value={c.cost ?? ""}
                      onChange={(e) => setPlatformCandidateField(c.id, "cost", e.target.value === "" ? null : Number(e.target.value))}
                    />
                    <input
                      className="cost-input"
                      type="number"
                      placeholder={t("Дроп ціна")}
                      title={t("Дроп ціна")}
                      style={{ width: 84 }}
                      value={c.dropPrice ?? ""}
                      onChange={(e) => setPlatformCandidateField(c.id, "dropPrice", e.target.value === "" ? null : Number(e.target.value))}
                    />
                    <input
                      className="cost-input"
                      type="number"
                      placeholder={t("На складі")}
                      title={t("На складі")}
                      style={{ width: 84 }}
                      value={c.stock ?? ""}
                      onChange={(e) => setPlatformCandidateField(c.id, "stock", e.target.value === "" ? null : Number(e.target.value))}
                    />
                  </div>
                </div>
              ))}
            </div>

            {(() => {
              // Рахуємо тут же (не окремий стан) — похідне від platformImportResult, немає
              // сенсу дублювати в стейті те, що завжди можна перелічити з наявних даних.
              const newCount = platformImportResult.candidates.filter((c) => !c.alreadyInCatalog).length;
              return (
                <div
                  className="nav-item"
                  style={{
                    display: "inline-flex",
                    marginTop: 10,
                    border: "1px solid var(--border)",
                    opacity: platformImportApplying || newCount === 0 ? 0.5 : 1,
                    pointerEvents: platformImportApplying || newCount === 0 ? "none" : "auto",
                  }}
                  onClick={applyPlatformImportToProducts}
                >
                  {platformImportApplying ? t("Додаю…") : t("Додати товари ({{n}})", { n: newCount })}
                </div>
              );
            })()}
          </div>
        )}

        {platformImportApplyResult && (
          <div style={{ marginTop: 10, fontSize: 12.5 }}>
            <span style={{ color: "var(--green)" }}>
              {t("Додано товарів: {{n}}", { n: platformImportApplyResult.created })}
            </span>
            {platformImportApplyResult.skipped?.length > 0 && (
              <div style={{ color: "var(--text-faint)", marginTop: 4 }}>
                {t("Пропущено (вже в каталозі): {{names}}", { names: platformImportApplyResult.skipped.join(", ") })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
