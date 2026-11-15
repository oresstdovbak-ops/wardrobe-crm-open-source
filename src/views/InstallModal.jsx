import { Download, MoreVertical } from "lucide-react";
import { BrowserAddressBarIllustration, KeycapLogo } from "../components/logos.jsx";

// Розмітка блоку InstallModal — винесена з Dashboard (App.jsx) дослівно. Стан і обробники
// поки що живуть у Dashboard і приходять пропсами; InstallModal нічого не зберігає сам.
export function InstallModal({
  installPromptEvent, isIOS, setInstallModalOpen, t, triggerInstallPrompt,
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
      }}
      onClick={() => setInstallModalOpen(false)}
    >
      <div
        className="panel"
        style={{ width: 380, padding: 20, textAlign: "left" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <KeycapLogo size={22} />
          <span style={{ fontSize: 14.5, fontWeight: 600, color: "var(--text)" }}>
            {t("Завантажити застосунок")}
          </span>
        </div>

        {/* Інструкція — ОСНОВНИЙ шлях, кнопка нижче (installPromptEvent) — лише бонус
            "якщо браузер сам запропонував". Раніше було навпаки (текст показувався лише
            коли кнопки нема) — живий баг: Chrome/Edge вирішують появу beforeinstallprompt
            власною евристикою залучення, непередбачувано (throttling, потрібні повторні
            візити) — власник показав живий приклад: звичайний (не застарілий) Windows-
            ноутбук, подія жодного разу не з'явилась, і людина бачила голий абзац тексту
            замість кнопки. Тепер інструкція показується ЗАВЖДИ, з наочним макетом (не
            покладаємось на подію, яка може не настати взагалі), а кнопка — просто швидший
            шлях, коли пощастило. "На інший пристрій" (поділитись посиланням) прибрано
            повністю на прохання власника — сама ідея "перешли собі посилання, щоб
            встановити на іншому пристрої" виявилась незрозумілою/незручною живим клієнтам
            із самого початку. */}
        <div style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 10 }}>
            {t("Як встановити")}
          </div>

          {isIOS ? (
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
              {t("У Safari натисни «Поділитися» внизу екрана → «На початковий екран».")}
            </p>
          ) : (
            <>
              {/* Обидва варіанти лежать в DOM одночасно, медіа-запит лише перемикає
                  видимість (той самий прийом, що й банер вище) — інакше десктоп бачив би
                  мобільну інструкцію і навпаки. */}
              {/* className сам вирішує display (media query, .install-modal-desktop-only
                  вище/нижче в <style>) — inline style тут НЕ можна ставити display: flex
                  напряму на цей div: inline-стилі завжди переважають CSS-клас, тож фіксоване
                  display:flex зробило б блок видимим і на мобільному, поверх мобільного
                  фолбека нижче (живий баг, спійманий скріншотом на 375px — обидва варіанти
                  показувались одночасно, накладені один на одного). Flex-розмітка — на
                  вкладеному div, а не на цьому. */}
              <div className="install-modal-desktop-only">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <span
                      style={{
                        width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                        background: "var(--amber)", color: "#0C0E0B", fontSize: 11, fontWeight: 700,
                        display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1,
                      }}
                    >
                      1
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 8px", lineHeight: 1.5 }}>
                        {t("У Chrome чи Edge шукай іконку «Застосунки» (сітка квадратиків із плюсиком) у панелі інструментів праворуч — поруч із зірочкою «Обране» й пазлом розширень.")}
                      </p>
                      <BrowserAddressBarIllustration />
                    </div>
                  </div>
                  {/* Без номера "2" і без конкретного альтернативного шляху — попередня
                      версія тут стверджувала, що є запасний шлях через меню ⋮, власник
                      перевірив живе меню Edge: такого пункту там нема. Чесний, менш
                      категоричний фолбек замість вигаданого точного шляху. */}
                  <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: 0, lineHeight: 1.5, paddingLeft: 30 }}>
                    {t("Не бачиш іконку? Браузер поки не пропонує встановлення для цього сайту — спробуй перезавантажити сторінку.")}
                  </p>
                </div>
              </div>
              <p className="install-modal-mobile-only" style={{ fontSize: 12.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
                {t("Відкрий меню")}{" "}
                <MoreVertical size={13} style={{ verticalAlign: "middle", margin: "0 2px" }} />{" "}
                {t("у верхньому куті браузера → «Встановити застосунок» або «Додати на головний екран».")}
              </p>
            </>
          )}

          {installPromptEvent && (
            <button
              className="icon-btn"
              style={{
                width: "auto",
                padding: "6px 14px",
                fontSize: 12.5,
                border: "1px solid var(--amber)",
                color: "var(--amber)",
                marginTop: 12,
              }}
              onClick={async () => {
                await triggerInstallPrompt();
                setInstallModalOpen(false);
              }}
            >
              <Download size={13} style={{ marginRight: 5 }} /> {t("Або натисни тут — встановити одразу")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
