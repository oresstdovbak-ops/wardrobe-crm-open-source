import { ChevronRight, Handshake, Package, Phone, Send, Sparkles, Trash2, X } from "lucide-react";
import React from "react";
import { SourceIcon } from "../../components/SourceIcon.jsx";
import { LOCALE_BY_LANG } from "../../i18n.jsx";
import { CLIENT_TAGS, fmt, PARTNER_TAGS, TAG_STYLES } from "../../lib/domain.js";
import { sourceMeta } from "../../lib/sourceMeta.js";

// Список чатів з тегами, AI-підказками й діями в рядку.
// Частина вкладки «Чати»: лише розмітка, стан і обробники приходять пропсами.
export function ChatsList({
  aiChecking, archiveChat, blockChat, bulkResult, busyStyle, chatCategoryTab, chats, lang, markPayoutPaid, openChat,
  openQuickTtnForChat, orderFormChatId, orders, products, runAiCheck, setNewOrder, setOrderFormChatId,
  setTtnLinkChatId, setTtnLinkError, setTtnLinkNeedsProduct, setTtnLinkProductId, setTtnLinkValue, submitTtnLink, t,
  ttnLinkChatId, ttnLinkError, ttnLinkNeedsProduct, ttnLinkProductId, ttnLinkSaving, ttnLinkValue,
  updateChatCategory, updateChatTag,
}) {
  return (
    <div className="panel" style={{ padding: 0 }}>
      {chats.filter((c) => (c.category || "client") === chatCategoryTab).length === 0 && (
        <p style={{ fontSize: 12.5, color: "var(--text-faint)", padding: 14 }}>
          {chatCategoryTab === "client"
            ? t("Чатів клієнтів ще немає. Вони з'являться тут автоматично, щойно клієнт напише боту в Telegram або в Direct в Instagram.")
            : t("Тут порожньо. Познач чат кнопкою 🤝 на потрібному контакті у вкладці «Клієнти», щоб перенести його сюди.")}
        </p>
      )}
      {chats
        .filter((c) => (c.category || "client") === chatCategoryTab)
        .map((c) => {
          const tagStyle = TAG_STYLES[c.tag];
          const isPartner = c.category === "partner";
          const duePayout = orders.find(
            (o) =>
              o.chatId === c.id &&
              o.status === "delivered" &&
              o.payoutAmount &&
              o.payoutStatus === "pending"
          );
          // Номер накладної, прив'язаної до цього чату (найсвіжіша, якщо їх декілька) —
          // показуємо прямо в списку, щоб власник наочно бачив сам факт прив'язки, а не
          // здогадувався з тегу чи висновку ШІ.
          const linkedTtnOrder = orders
            .filter((o) => o.chatId === c.id && o.ttn)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
          // Дропер може мати ДРУГУ активну накладну одночасно (новий цикл почався, поки
          // за попереднім ще не розрахувались) — сам тег чату відображає лише найпросунутішу
          // стадію (бекенд, novaposhta.js), тож без цього власник не бачив би, що є ще одна
          // накладна на ІНШІЙ стадії. Показуємо лише коли є ІНШИЙ номер ТТН, ніж у
          // linkedTtnOrder — раніше звірялись за тегом (словом), і якщо один і той самий
          // фізичний номер накладної випадково потрапляв у CRM двома окремими записами
          // замовлення, це виглядало як "ще одна накладна", хоча по факту вона одна й та
          // сама, вже виплачена. Звірка за реальним номером ТТН такий фантомний дубль більше
          // не покаже.
          // Рахуємо лише замовлення з РЕАЛЬНО прив'язаною накладною (є o.ttn) — інакше
          // сюди потрапляло й щойно створене замовлення без ТТН (яке ще навіть не є
          // "накладною"), і підказка стверджувала, що накладних дві, коли фізично
          // прив'язана лише одна.
          const otherPartnerOrder = isPartner
            ? orders
                .filter(
                  (o) =>
                    o.chatId === c.id &&
                    o.ttn &&
                    o.ttn !== linkedTtnOrder?.ttn &&
                    // Замовлення, за яке вже РОЗРАХОВАНО (payoutStatus "paid") — не рахуємо як
                    // "ще одну накладну": закритий цикл (виплачено вручну через тег чи через
                    // бейдж "Виплатити" вище) не повинен вічно спливати тут поруч із генуїнно
                    // новим, ще активним циклом того самого дропера. Той самий фільтр, що вже є
                    // на бекенді для mostAdvancedPartnerTag (novaposhta.js, siblingOrders) —
                    // тут його бракувало, тож стара вже закрита накладна й далі "плутала" цю
                    // підказку навіть після ручного "Виплачено".
                    !(o.status === "delivered" && o.payoutStatus === "paid")
                )
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null
            : null;
          return (
            <React.Fragment key={c.id}>
              <div className="chat-item">
                <div
                  className="src-icon"
                  style={{ background: sourceMeta(c.source).bg }}
                >
                  <SourceIcon source={c.source} size={15} />
                </div>

                <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => openChat(c)}>
                  <div className="chat-name" style={{ fontWeight: c.unreadCount > 0 ? 700 : 500 }}>
                    {c.name}
                    {/* Мультиакаунт OLX — коли повідомлення прийшло з конкретного з N
                        підключених акаунтів, показуємо його назву в дужках, щоб було
                        видно, з якого саме оголошення/акаунту написав клієнт. */}
                    {c.source === "olx" && c.integrationLabel && (
                      <span style={{ fontWeight: 400, color: "var(--text-faint)" }}> ({c.integrationLabel})</span>
                    )}
                    {/* Час останнього повідомлення — одразу після ніку (той самий формат
                        dateStyle/timeStyle "short", що й під кожним повідомленням усередині
                        відкритого чату), щоб дата була видна і ЗОВНІ, у списку. */}
                    {c.lastMessageAt && (
                      <span style={{ fontSize: 10.5, fontWeight: 400, color: "var(--text-faint)", marginLeft: 8 }}>
                        {new Date(c.lastMessageAt).toLocaleString(LOCALE_BY_LANG[lang] || "uk-UA", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    )}
                    {c.unreadCount > 0 && (
                      <span className="unread-badge" style={{ marginLeft: 7 }}>{c.unreadCount}</span>
                    )}
                  </div>
                  <div
                    className="chat-msg"
                    style={{
                      fontWeight: c.unreadCount > 0 ? 600 : 400,
                      color: c.unreadCount > 0 ? "var(--text)" : "var(--text-muted)",
                    }}
                  >
                    {c.lastMessage || "—"}
                  </div>
                  <div className="chat-phone">
                    {/* isPartner: для партнерських (дроп) чатів іконку телефону й сам номер
                        тепер ховаємо ПОВНІСТЮ (не лише номер, як було — порожній "телефон — "
                        усе одно читався як "тут мав бути номер, а його нема"). Той самий чат
                        обслуговує багатьох різних кінцевих клієнтів дропера, тож це поле не
                        належить конкретному співрозмовнику в принципі (див. коментар у
                        openQuickTtnForChat) — для клієнтських чатів іконка+номер лишаються
                        без змін. */}
                    {!isPartner && (
                      <>
                        <Phone size={10} /> {c.phone || "—"}
                      </>
                    )}
                    {linkedTtnOrder && (
                      <span style={{ marginLeft: isPartner ? 0 : 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Package size={10} /> {linkedTtnOrder.ttn}
                      </span>
                    )}
                  </div>
                  {c.aiNote && (
                    <div
                      style={{
                        fontSize: 11,
                        color: c.aiMismatch ? "var(--blue)" : "var(--amber)",
                        marginTop: 4,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Sparkles size={11} /> {c.aiNote}
                    </div>
                  )}
                  {/* "Перевірити всі" — той самий формат помилки, що й одиночна AI-перевірка
                      (напис під конкретним чатом), а не одна сира помилка загалом на всіх. */}
                  {!c.aiNote && bulkResult?.category === chatCategoryTab && (() => {
                    const failedEntry = bulkResult.results.find((r) => r.chatId === c.id && r.error);
                    if (!failedEntry) return null;
                    const friendly = failedEntry.error.includes("429")
                      ? t("забагато запитів поспіль, спробуй перевірити цей чат окремо за хвилину")
                      : failedEntry.error;
                    return (
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--red)",
                          marginTop: 4,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Sparkles size={11} /> {t("Не вдалось перевірити: {{err}}", { err: friendly })}
                      </div>
                    );
                  })()}
                  {duePayout && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--green)",
                        marginTop: 4,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      {t("Виплатити {{amount}} ₴", { amount: fmt(duePayout.payoutAmount) })}
                      <span
                        className="nav-item"
                        style={{ display: "inline-flex", fontSize: 10.5, padding: "2px 7px", ...busyStyle(`payout:${duePayout.id}`) }}
                        onClick={() => markPayoutPaid(duePayout.id, "paid")}
                      >
                        {t("Виплачено")}
                      </span>
                    </div>
                  )}
                  {otherPartnerOrder && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-faint)",
                        marginTop: 4,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Package size={11} /> {t("Є ще одна накладна цього дропера: {{ttn}}", { ttn: otherPartnerOrder.ttn })}
                    </div>
                  )}
                </div>

                {/* Окрема обгортка для всього кластера дій — на десктопі це просто ще
                    кілька елементів у тому самому рядку (gap звідти успадковується
                    через flex-обгортку), а на мобільному (CSS нижче) вона переноситься
                    одним блоком під текст переписки, а не лізе поверх нього/обрізається
                    за межею екрана, як лізло раніше. */}
                <div className="chat-item-actions">
                  <button
                    className="icon-btn"
                    title={t("AI-перевірка: чи тег відповідає переписці")}
                    disabled={aiChecking === c.id}
                    onClick={() => runAiCheck(c.id)}
                  >
                    <Sparkles size={13} style={aiChecking === c.id ? { opacity: 0.4 } : undefined} />
                  </button>

                  <button
                    className="icon-btn"
                    title={isPartner ? t("Перевести в клієнти") : t("Позначити як дропера/партнера")}
                    onClick={() => updateChatCategory(c.id, isPartner ? "client" : "partner")}
                  >
                    <Handshake size={13} />
                  </button>

                  <button
                    className="icon-btn"
                    title={t("Прибрати чат (замовлення закрите) — повернеться, щойно клієнт напише знову")}
                    onClick={() => archiveChat(c.id)}
                  >
                    <X size={13} />
                  </button>

                  <button
                    className="icon-btn"
                    title={t("Видалити назавжди (спам / не бізнес-чат) — навіть якщо напишуть знову, не повернеться")}
                    onClick={() => blockChat(c.id, c.name)}
                  >
                    <Trash2 size={13} />
                  </button>

                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", fontSize: 11.5, padding: "5px 9px" }}
                    onClick={() => {
                      setOrderFormChatId(orderFormChatId === c.id ? null : c.id);
                      setNewOrder({
                        productId: "",
                        city: "",
                        amount: "",
                        ttn: "",
                        payoutAmount: "",
                        phone: "",
                      });
                      setTtnLinkChatId(null);
                      setTtnLinkValue("");
                      setTtnLinkError(null);
                      setTtnLinkNeedsProduct(false);
                      setTtnLinkProductId("");
                    }}
                  >
                    {t("Нове замовлення")}
                  </div>

                  <select
                    className="tag-pill tag-select"
                    value={c.tag}
                    onChange={(e) => updateChatTag(c.id, e.target.value)}
                    style={{ background: tagStyle.bg, color: tagStyle.fg }}
                  >
                    {(isPartner ? PARTNER_TAGS : CLIENT_TAGS).map((tagName) => (
                      <option key={tagName} value={tagName}>
                        {t(tagName)}
                      </option>
                    ))}
                  </select>

                  <ChevronRight size={15} color="#565C4E" />
                </div>
              </div>

              {orderFormChatId === c.id && ttnLinkChatId !== c.id && (
                <div
                  style={{
                    background: "var(--panel-2)",
                    padding: "10px 14px",
                    borderBottom: "1px solid var(--border)",
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex" }}
                    title={t("Замовлення вже оформлено напряму в Новій Пошті — просто вкажи номер, решту підтягнемо самі")}
                    onClick={() => {
                      setTtnLinkChatId(c.id);
                      setTtnLinkValue("");
                      setTtnLinkError(null);
                      setTtnLinkNeedsProduct(false);
                      setTtnLinkProductId("");
                    }}
                  >
                    {t("Прив'язати ТТН")}
                  </div>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex", color: "var(--green)" }}
                    title={t("Повна форма: товар, вага, отримувач — і одразу створити нову накладну")}
                    onClick={() => openQuickTtnForChat(c.id)}
                  >
                    <Send size={12} style={{ marginRight: 4 }} /> {t("Створити ТТН")}
                  </div>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex" }}
                    onClick={() => setOrderFormChatId(null)}
                  >
                    {t("Скасувати")}
                  </div>
                </div>
              )}
              {orderFormChatId === c.id && ttnLinkChatId === c.id && (
                <div
                  style={{
                    background: "var(--panel-2)",
                    padding: "10px 14px",
                    borderBottom: "1px solid var(--border)",
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <input
                    className="cost-input"
                    style={{ width: 200 }}
                    placeholder={t("Номер ТТН")}
                    autoFocus
                    value={ttnLinkValue}
                    onChange={(e) => setTtnLinkValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !ttnLinkSaving && submitTtnLink(c.id)}
                    disabled={ttnLinkSaving}
                  />
                  {ttnLinkNeedsProduct && (
                    <select
                      className="cost-input"
                      style={{ width: 160 }}
                      value={ttnLinkProductId}
                      onChange={(e) => setTtnLinkProductId(e.target.value)}
                    >
                      <option value="">{t("Не вдалось визначити товар — обери сам")}</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <div
                    className="nav-item"
                    style={{
                      display: "inline-flex",
                      color: "var(--green)",
                      opacity: ttnLinkSaving || (ttnLinkNeedsProduct && !ttnLinkProductId) ? 0.5 : 1,
                      pointerEvents: ttnLinkSaving || (ttnLinkNeedsProduct && !ttnLinkProductId) ? "none" : "auto",
                    }}
                    onClick={() => submitTtnLink(c.id)}
                  >
                    <Send size={12} style={{ marginRight: 4 }} /> {ttnLinkSaving ? t("Прив'язую…") : t("Прив'язати")}
                  </div>
                  <div
                    className="nav-item"
                    style={{ display: "inline-flex" }}
                    onClick={() => {
                      setTtnLinkChatId(null);
                      setTtnLinkValue("");
                      setTtnLinkError(null);
                      setTtnLinkNeedsProduct(false);
                      setTtnLinkProductId("");
                    }}
                  >
                    {t("Скасувати")}
                  </div>
                  {ttnLinkError && <span style={{ fontSize: 12, color: "var(--red)" }}>{ttnLinkError}</span>}
                </div>
              )}
            </React.Fragment>
          );
        })}
    </div>
  );
}
