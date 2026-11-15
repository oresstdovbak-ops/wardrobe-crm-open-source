import { Bell, Pencil, Plus, X } from "lucide-react";
import { TelegramLogo } from "../components/logos.jsx";
import { LOCALE_BY_LANG } from "../i18n.jsx";
import { formatTimeInput } from "../lib/domain.js";

// Розмітка вкладки "jarvis" — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; JarvisTab нічого не зберігає сам.
export function JarvisTab({
  addNote, askConfirm, clearJarvisChat, clearNoteReminder, connectedTypes, deleteNote, editingReminderDay,
  editingReminderError, editingReminderId, editingReminderTime, editingReminderVia, handleJarvisFileSelect,
  jarvisAttachment, jarvisEffort, jarvisError, jarvisFileInputRef, jarvisInput, jarvisMessages, jarvisModel,
  jarvisScrollRef, jarvisSending, lang, newNoteRemindDay, newNoteRemindError, newNoteRemindTime, newNoteRemindVia,
  newNoteText, newNoteTitle, notes, renderJarvisText, saveNoteReminder, sendJarvisMessage, setEditingReminderDay,
  setEditingReminderError, setEditingReminderId, setEditingReminderTime, setEditingReminderVia, setJarvisAttachment,
  setJarvisEffort, setJarvisInput, setJarvisModel, setNewNoteRemindDay, setNewNoteRemindTime, setNewNoteRemindVia,
  setNewNoteText, setNewNoteTitle, t,
}) {
  return (
    <>
      {/* Раніше опис сидів у ТІЙ САМІЙ flex-row, що й кнопка "Очистити чат" (title+опис
          зліва, кнопка справа, flex-row на всю висоту цього блоку). Через це flexbox
          резервував колонку під ширину кнопки для ВСІЄЇ висоти рядка — навіть попри те,
          що кнопка лише 30px заввишки й стоїть тільки вгорі, кожен наступний рядок абзацу
          (2-й, 3-й...) все одно звужувався під ту ж колонку, лишаючи праворуч порожню
          смугу на всю висоту тексту. Тепер title — окремий рядок на всю ширину, опис —
          самостійний блок під ним, а кнопка перенесена ПІД опис (не поруч з заголовком,
          де вона сиротливо висіла в кутку): там, під останнім рядком абзацу, і так лишається
          порожнє місце по правому краю. */}
      <p className="page-sub" style={{ fontSize: "clamp(13px, 3.4vw, 15px)", lineHeight: 1.55, marginTop: 3 }}>
        {t("Вбудований асистент — пиши команди чи питання своїми словами. Бачить чати, товари, замовлення й Нову Пошту та може діяти сам (написати клієнту, оформити замовлення, створити ТТН) лише коли ти прямо про це просиш.")}
      </p>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
        <button
          className="icon-btn"
          style={{ width: "auto", padding: "4px 10px", fontSize: 11.5, whiteSpace: "nowrap" }}
          title={t("Видалити всю історію розмови")}
          onClick={() =>
            askConfirm(t("Очистити всю історію розмови з Jarvis/DUM-E? Дію не можна скасувати."), clearJarvisChat)
          }
        >
          <X size={12} style={{ marginRight: 4 }} /> {t("Очистити чат")}
        </button>
      </div>

      {/* height: 480 фіксовано працює на десктопі, але на мобільному (навіть із
          min(480px,50vh) — на типовому iPhone-viewport ~700-750px це й досі ~350-375px,
          половина екрана) з'їдало майже весь екран порожнім боксом ще ДО самого поля
          вводу. 38vh — відчутно нижче саме на мобільному, а min(…, 480px) лишає десктоп
          як був (там 38vh при типовій висоті вікна ≥900px все одно впирається в 480). */}
      <div className="panel" style={{ display: "flex", flexDirection: "column", height: "min(480px, 38vh)" }}>
        <div ref={jarvisScrollRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, padding: "4px 2px" }}>
          {jarvisMessages.length === 0 && (
            <p style={{ fontSize: 12.5, color: "var(--text-faint)" }}>
              {t("Напиши, наприклад: \"знайди чат Орест Довбак і створи ТТН на AirPods Pro 2, 1150 грн\".")}
            </p>
          )}
          {jarvisMessages
            .filter((m) => m.role !== "tool")
            .map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  background: m.role === "user" ? "rgba(227,165,66,0.14)" : "var(--panel-2)",
                  borderRadius: 8,
                  padding: "7px 11px",
                  fontSize: 12.5,
                  maxWidth: "75%",
                  whiteSpace: "pre-wrap",
                }}
              >
                {m.role === "assistant" && (
                  <div style={{ fontSize: 10, color: "var(--text-faint)", marginBottom: 3 }}>
                    {m.model === "groq" ? "DUM-E" : "Jarvis"}
                  </div>
                )}
                {renderJarvisText(m.text)}
              </div>
            ))}
          {jarvisSending && (
            <div style={{ alignSelf: "flex-start", fontSize: 12, color: "var(--text-faint)" }}>
              {jarvisModel === "groq" ? "DUM-E" : "Jarvis"} {t("думає…")}
            </div>
          )}
        </div>
        {jarvisError && <p style={{ color: "var(--red)", fontSize: 12, margin: "6px 0 0" }}>{jarvisError}</p>}

        {jarvisAttachment && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 10,
              padding: "4px 8px",
              background: "var(--panel-2)",
              borderRadius: 6,
              width: "fit-content",
            }}
          >
            <img src={jarvisAttachment.previewUrl} alt="" style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 4 }} />
            <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{jarvisAttachment.name}</span>
            <button className="icon-btn" title={t("Прибрати")} onClick={() => setJarvisAttachment(null)}>
              <X size={11} />
            </button>
          </div>
        )}

        {/*Явний padding нижче замість дефолтних .cost-input (5px 7px) / .nav-item
            (8-9px на мобільному) — поруч з компактним рядком "Швидко/Середньо/Ретельно"
            під ним (padding 2px 6px) той рядок виглядав помітно нижчим/приземкуватим. */}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input
            className="cost-input"
            style={{ flex: 1, padding: "5px 10px" }}
            placeholder={t("Напиши {{name}}, що зробити…", { name: jarvisModel === "groq" ? "DUM-E" : "Jarvis" })}
            value={jarvisInput}
            onChange={(e) => setJarvisInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendJarvisMessage()}
            disabled={jarvisSending}
          />
          <div
            className="nav-item"
            style={{ display: "inline-flex", opacity: jarvisSending ? 0.5 : 1, padding: "6px 12px" }}
            onClick={sendJarvisMessage}
          >
            {t("Надіслати")}
          </div>
        </div>

        {/* Раніше один-в-один ряд (space-between, обидва кластери з однаковим .icon-btn
            стилем) — на вузькому екрані "старанність" і "модель" візуально зливались в
            один невиразний ряд однакових пігулок, а DUM-E з правого краю вилазив за межі
            екрана. Тепер кожен кластер — окрема підписана група зі своїм фоном (panel-2).
            nowrap + щільніші відступи/шрифт саме тут — обидві групи фізично влазять в
            один рядок на мобільному (перевірено на ширину ~360-390px), а не переносяться
            чи ріжуться. */}
        <div
          className="jarvis-toolbar-row"
          style={{
            display: "flex",
            flexWrap: "nowrap",
            alignItems: "center",
            gap: 6,
            marginTop: 8,
            paddingTop: 8,
            borderTop: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 3,
              alignItems: "center",
              background: "var(--panel-2)",
              borderRadius: 8,
              padding: 3,
              flexShrink: 0,
            }}
          >
            <input
              ref={jarvisFileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => handleJarvisFileSelect(e.target.files?.[0])}
            />
            <button
              className="icon-btn"
              title={jarvisModel === "groq" ? t("DUM-E не вміє бачити зображення — переключись на Jarvis") : t("Прикріпити фото")}
              disabled={jarvisModel === "groq"}
              style={{ width: 20, height: 20, opacity: jarvisModel === "groq" ? 0.4 : 1, border: "none" }}
              onClick={() => jarvisFileInputRef.current?.click()}
            >
              <Plus size={12} />
            </button>
            {["low", "medium", "high"].map((lvl) => (
              <button
                key={lvl}
                className="icon-btn jarvis-pill"
                style={{
                  width: "auto",
                  padding: "2px 6px",
                  fontSize: 9.5,
                  border: "none",
                  whiteSpace: "nowrap",
                  background: jarvisEffort === lvl ? "var(--panel)" : "transparent",
                  color: jarvisEffort === lvl ? "var(--text)" : "var(--text-faint)",
                  fontWeight: jarvisEffort === lvl ? 900 : 700,
                }}
                title={t("Рівень старанності — вище, повільніше, але точніше")}
                onClick={() => setJarvisEffort(lvl)}
              >
                {lvl === "low" ? t("Швидко") : lvl === "medium" ? t("Середньо") : t("Ретельно")}
              </button>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              gap: 3,
              marginLeft: "auto",
              background: "var(--panel-2)",
              borderRadius: 8,
              padding: 3,
              flexShrink: 0,
            }}
          >
            <button
              className="icon-btn jarvis-pill"
              style={{
                width: "auto",
                padding: "2px 8px",
                fontSize: 10.5,
                border: "none",
                whiteSpace: "nowrap",
                background: jarvisModel === "groq" ? "var(--panel)" : "transparent",
                color: jarvisModel === "groq" ? "var(--green)" : "var(--text-faint)",
                fontWeight: jarvisModel === "groq" ? 900 : 700,
              }}
              onClick={() => setJarvisModel("groq")}
              title={t("DUM-E — безкоштовний помічник, увімкнений за замовчуванням")}
            >
              DUM-E
            </button>
            <button
              className="icon-btn jarvis-pill"
              style={{
                width: "auto",
                padding: "2px 8px",
                fontSize: 10.5,
                border: "none",
                whiteSpace: "nowrap",
                background: jarvisModel === "claude" ? "var(--panel)" : "transparent",
                color: jarvisModel === "claude" ? "var(--amber)" : "var(--text-faint)",
                fontWeight: jarvisModel === "claude" ? 900 : 700,
              }}
              onClick={() => setJarvisModel("claude")}
              title={t("Jarvis (Claude) — платна опція, потребує власного ключа Anthropic")}
            >
              Jarvis
            </button>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-head">
          <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Pencil size={15} /> {t("Нотатки")}
          </div>
        </div>
        <p className="panel-note" style={{ marginBottom: 12, lineHeight: 1.5 }}>
          {t("Попроси Jarvis щось «запам'ятати» в чаті вище — з'явиться тут. Можна й додавати вручну.")}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: newNoteRemindError ? 4 : 12 }}>
          <input
            className="cost-input"
            style={{ width: 180 }}
            placeholder={t("Заголовок (необов'язково)")}
            value={newNoteTitle}
            onChange={(e) => setNewNoteTitle(e.target.value)}
          />
          <input
            className="cost-input"
            style={{ flex: 1, minWidth: 200 }}
            placeholder={t("Текст нотатки")}
            value={newNoteText}
            onChange={(e) => setNewNoteText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addNote()}
          />
          {/* Нагадування — два прості поля замість нативного datetime-picker (див. коментар
              біля parseReminderInput вище): плейсхолдери показують сьогоднішній день і
              поточний час, власник просто вписує свої цифри поверх того, що хоче змінити. */}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }} title={t("Нагадати (необов'язково) — прийде в підключений Telegram. Місяць мається на увазі поточний")}>
            <Bell size={12} style={{ color: "var(--text-faint)" }} />
            <input
              className="cost-input"
              inputMode="numeric"
              style={{ width: 40, textAlign: "center" }}
              placeholder={String(new Date().getDate()).padStart(2, "0")}
              value={newNoteRemindDay}
              onChange={(e) => setNewNoteRemindDay(e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
            />
            <span style={{ color: "var(--text-faint)", fontSize: 12 }}>{t("числа о")}</span>
            <input
              className="cost-input"
              style={{ width: 56, textAlign: "center" }}
              placeholder={`${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`}
              value={newNoteRemindTime}
              onChange={(e) => setNewNoteRemindTime(formatTimeInput(e.target.value))}
            />
            {/* Куди слати нагадування — показуємо перемикач лише коли є куди слати в
                Telegram; без підключення канал завжди "crm" і вибирати нема з чого. */}
            {connectedTypes.has("telegram") && (
              <div style={{ display: "flex", gap: 2, background: "var(--panel-2)", borderRadius: 7, padding: 2, flexShrink: 0 }}>
                <button
                  type="button"
                  className="icon-btn"
                  style={{
                    width: "auto", padding: "2px 7px", fontSize: 10, border: "none", whiteSpace: "nowrap",
                    display: "inline-flex", alignItems: "center", gap: 3,
                    background: (newNoteRemindVia || "telegram") === "telegram" ? "var(--panel)" : "transparent",
                    color: (newNoteRemindVia || "telegram") === "telegram" ? "#29A9EA" : "var(--text-faint)",
                    fontWeight: (newNoteRemindVia || "telegram") === "telegram" ? 900 : 700,
                  }}
                  onClick={() => setNewNoteRemindVia("telegram")}
                  title={t("Надіслати в Telegram")}
                >
                  <TelegramLogo size={12} /> Telegram
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  style={{
                    width: "auto", padding: "2px 7px", fontSize: 10, border: "none", whiteSpace: "nowrap",
                    display: "inline-flex", alignItems: "center", gap: 3,
                    background: newNoteRemindVia === "crm" ? "var(--panel)" : "transparent",
                    color: newNoteRemindVia === "crm" ? "var(--amber)" : "var(--text-faint)",
                    fontWeight: newNoteRemindVia === "crm" ? 900 : 700,
                  }}
                  onClick={() => setNewNoteRemindVia("crm")}
                  title={t("Показати лише дзвіночком у CRM")}
                >
                  <Bell size={12} /> CRM
                </button>
              </div>
            )}
          </div>
          <div className="nav-item" style={{ display: "inline-flex", border: "1px solid var(--border)", opacity: newNoteText.trim() ? 1 : 0.5 }} onClick={addNote}>
            <Plus size={13} style={{ marginRight: 4 }} /> {t("Додати")}
          </div>
        </div>
        {newNoteRemindError && (
          <p style={{ color: "var(--red)", fontSize: 11.5, margin: "0 0 12px" }}>{newNoteRemindError}</p>
        )}
        {notes.length === 0 ? (
          <p className="panel-note">{t("Ще немає жодної нотатки.")}</p>
        ) : (
          notes.map((n) => (
            <div key={n.id} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5, gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {n.title && <div style={{ fontWeight: 600, marginBottom: 2 }}>{n.title}</div>}
                <div style={{ color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>{n.text}</div>
                {n.remindAt && !n.remindedAt && (
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 5, fontSize: 11.5, color: "var(--amber)" }}>
                    <Bell size={11} />
                    {t("Нагадає {{time}}", { time: new Date(n.remindAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA", { dateStyle: "short", timeStyle: "short" }) })}
                    {n.remindVia === "telegram" ? (
                      <span title={t("В Telegram")} style={{ display: "inline-flex", color: "#29A9EA" }}>
                        <TelegramLogo size={11} />
                      </span>
                    ) : (
                      <span style={{ color: "var(--text-faint)", fontSize: 10.5 }}>CRM</span>
                    )}
                    <button className="icon-btn" title={t("Прибрати нагадування")} onClick={() => clearNoteReminder(n.id)} style={{ padding: 1 }}>
                      <X size={10} />
                    </button>
                  </div>
                )}
                {n.remindAt && n.remindedAt && (
                  <div style={{ marginTop: 5, fontSize: 11.5, color: "var(--text-faint)" }}>
                    {t("Нагадування вже надіслано")}
                  </div>
                )}
                {editingReminderId === n.id ? (
                  <div style={{ marginTop: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input
                        className="cost-input"
                        inputMode="numeric"
                        style={{ width: 40, textAlign: "center" }}
                        placeholder={String(new Date().getDate()).padStart(2, "0")}
                        value={editingReminderDay}
                        onChange={(e) => setEditingReminderDay(e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                        autoFocus
                      />
                      <span style={{ color: "var(--text-faint)", fontSize: 12 }}>{t("числа о")}</span>
                      <input
                        className="cost-input"
                        style={{ width: 56, textAlign: "center" }}
                        placeholder={`${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`}
                        value={editingReminderTime}
                        onChange={(e) => setEditingReminderTime(formatTimeInput(e.target.value))}
                        onKeyDown={(e) => e.key === "Enter" && saveNoteReminder(n.id)}
                      />
                      {connectedTypes.has("telegram") && (
                        <div style={{ display: "flex", gap: 2, background: "var(--panel-2)", borderRadius: 7, padding: 2, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{
                              width: "auto", padding: "2px 7px", fontSize: 10, border: "none", whiteSpace: "nowrap",
                              display: "inline-flex", alignItems: "center", gap: 3,
                              background: (editingReminderVia || "telegram") === "telegram" ? "var(--panel)" : "transparent",
                              color: (editingReminderVia || "telegram") === "telegram" ? "#29A9EA" : "var(--text-faint)",
                              fontWeight: (editingReminderVia || "telegram") === "telegram" ? 900 : 700,
                            }}
                            onClick={() => setEditingReminderVia("telegram")}
                            title={t("Надіслати в Telegram")}
                          >
                            <TelegramLogo size={12} /> Telegram
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{
                              width: "auto", padding: "2px 7px", fontSize: 10, border: "none", whiteSpace: "nowrap",
                              display: "inline-flex", alignItems: "center", gap: 3,
                              background: editingReminderVia === "crm" ? "var(--panel)" : "transparent",
                              color: editingReminderVia === "crm" ? "var(--amber)" : "var(--text-faint)",
                              fontWeight: editingReminderVia === "crm" ? 900 : 700,
                            }}
                            onClick={() => setEditingReminderVia("crm")}
                            title={t("Показати лише дзвіночком у CRM")}
                          >
                            <Bell size={12} /> CRM
                          </button>
                        </div>
                      )}
                      <button className="icon-btn" title={t("Зберегти")} onClick={() => saveNoteReminder(n.id)}>
                        <Plus size={12} />
                      </button>
                      <button
                        className="icon-btn"
                        title={t("Скасувати")}
                        onClick={() => { setEditingReminderId(null); setEditingReminderDay(""); setEditingReminderTime(""); setEditingReminderVia(""); setEditingReminderError(null); }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                    {editingReminderError && (
                      <p style={{ color: "var(--red)", fontSize: 11.5, margin: "4px 0 0" }}>{editingReminderError}</p>
                    )}
                  </div>
                ) : (
                  !n.remindAt && (
                    <button
                      className="icon-btn"
                      title={t("Поставити нагадування")}
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 5, fontSize: 11.5, width: "auto", padding: "2px 6px" }}
                      onClick={() => { setEditingReminderId(n.id); setEditingReminderDay(""); setEditingReminderTime(""); setEditingReminderVia(""); setEditingReminderError(null); }}
                    >
                      <Bell size={11} /> {t("Нагадати")}
                    </button>
                  )
                )}
              </div>
              <button className="icon-btn" title={t("Видалити")} onClick={() => deleteNote(n.id)}>
                <X size={12} />
              </button>
            </div>
          ))
        )}
      </div>
    </>
  );
}
