import React, { useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { parseReminderInput } from "../lib/domain.js";

// Стан і дії домену, якими користується лише JarvisTab. Винесено з Dashboard
// (App.jsx) дослівно; хук викликається в Dashboard, тому стан живе стільки ж, скільки й раніше.
export function useJarvisDomain({
  askConfirm, business, connectedTypes, jarvisMessages, runLocked, setError, setJarvisError, setJarvisMessages,
  setNotes, t, tab,
}) {
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteText, setNewNoteText] = useState("");

  // Нагадування по нотатці (Note.remindAt, окрема функція від самого запису — CRM сама
  // шле в підключений особистий Telegram власника о цей час, services/reminders.js на
  // бекенді). Ручний ввід замість нативного <input type="datetime-local"> (той відкриває
  // системний календар браузера/ОС — білий, не в стилі застосунку, і його неможливо
  // перестилізувати CSS) — власник просив просто поле "День" + "Час", місяць/рік завжди
  // мається на увазі поточний (parseReminderInput нижче сам переносить на наступний місяць,
  // якщо обраний день+час цього місяця вже минув). newNoteRemindDay/Time — форма створення;
  // editingReminderId/Day/Time — inline-редактор нагадування на вже існуючій нотатці.
  const [newNoteRemindDay, setNewNoteRemindDay] = useState("");
  const [newNoteRemindTime, setNewNoteRemindTime] = useState("");
  const [newNoteRemindError, setNewNoteRemindError] = useState(null);

  // Куди слати нагадування — "" означає "ще не чіпав перемикач", тоді ефективне значення
  // визначається в рендері (телеграм за замовчуванням, якщо підключений, інакше crm) — не
  // можна порахувати дефолт тут напряму, бо connectedTypes рахується нижче за текстом файлу.
  const [newNoteRemindVia, setNewNoteRemindVia] = useState("");
  const [editingReminderId, setEditingReminderId] = useState(null);
  const [editingReminderDay, setEditingReminderDay] = useState("");
  const [editingReminderTime, setEditingReminderTime] = useState("");
  const [editingReminderVia, setEditingReminderVia] = useState("");
  const [editingReminderError, setEditingReminderError] = useState(null);
  const [jarvisInput, setJarvisInput] = useState("");
  const [jarvisSending, setJarvisSending] = useState(false);

  // За замовчуванням береться той самий провайдер, що обрано в Налаштуваннях (AI-провайдер
  // для аналізу чатів) — власник, який лишив там DUM-E, найімовірніше, і в чаті хоче DUM-E.
  const [jarvisModel, setJarvisModel] = useState(business?.aiProvider || "groq");

 // "claude" (Jarvis, платна) | "groq" (DUM-E, дефолт)
  const [jarvisEffort, setJarvisEffort] = useState("medium");

 // "low" | "medium" | "high"
  const [jarvisAttachment, setJarvisAttachment] = useState(null);

 // { mediaType, data, name, previewUrl }
  const jarvisFileInputRef = useRef(null);
  const jarvisScrollRef = useRef(null);

  const loadJarvisMessages = async () => {
    try {
      setJarvisMessages(await api("/api/jarvis/messages"));
    } catch (e) {
      setJarvisError(e.message);
    }
  };
  const addNote = () =>
    runLocked("addNote", async () => {
      if (!newNoteText.trim()) return;
      const parsed = parseReminderInput(newNoteRemindDay, newNoteRemindTime);
      if (parsed === "invalid") {
        setNewNoteRemindError(t("Не вдалось розпізнати день/час — приклад: день 14, час 09:30"));
        return;
      }
      setNewNoteRemindError(null);
      // Ефективний канал — лише якщо Telegram підключений (інакше перемикач і не показаний,
      // завжди йде дефолтний "crm" з бекенду); "" (перемикач ще не чіпали) означає "телеграм"
      // за замовчуванням, той самий пріоритет, що був до появи вибору каналу.
      const remindVia = parsed && connectedTypes.has("telegram") ? newNoteRemindVia || "telegram" : undefined;
      try {
        const created = await api("/api/notes", {
          method: "POST",
          body: JSON.stringify({ title: newNoteTitle.trim() || undefined, text: newNoteText.trim(), remindAt: parsed || undefined, remindVia }),
        });
        setNotes((prev) => [created, ...prev]);
        setNewNoteTitle("");
        setNewNoteText("");
        setNewNoteRemindDay("");
        setNewNoteRemindTime("");
        setNewNoteRemindVia("");
      } catch (e) {
        setError(e.message);
      }
    });
  const deleteNote = (id) => {
    askConfirm(t("Видалити цю нотатку?"), async () => {
      try {
        await api(`/api/notes/${id}`, { method: "DELETE" });
        setNotes((prev) => prev.filter((n) => n.id !== id));
      } catch (e) {
        setError(e.message);
      }
    });
  };

  // Ставить/змінює нагадування на вже існуючій нотатці — "День"+"Час" зі свого inline-редактора
  // (editingReminderId/editingReminderDay/editingReminderTime), той самий парсер, що й у addNote.
  const saveNoteReminder = async (id) => {
    const parsed = parseReminderInput(editingReminderDay, editingReminderTime);
    if (parsed === "invalid" || parsed === null) {
      setEditingReminderError(t("Не вдалось розпізнати день/час — приклад: день 14, час 09:30"));
      return;
    }
    const remindVia = connectedTypes.has("telegram") ? editingReminderVia || "telegram" : undefined;
    try {
      const updated = await api(`/api/notes/${id}`, { method: "PATCH", body: JSON.stringify({ remindAt: parsed, remindVia }) });
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
      setEditingReminderId(null);
      setEditingReminderDay("");
      setEditingReminderTime("");
      setEditingReminderVia("");
      setEditingReminderError(null);
    } catch (e) {
      setError(e.message);
    }
  };
  const clearNoteReminder = async (id) => {
    try {
      const updated = await api(`/api/notes/${id}`, { method: "PATCH", body: JSON.stringify({ remindAt: null }) });
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (tab === "jarvis") loadJarvisMessages();
  }, [tab]);

  // Автоскрол вниз — і при відкритті вкладки, і на кожне нове повідомлення.
  useEffect(() => {
    if (tab === "jarvis" && jarvisScrollRef.current) {
      jarvisScrollRef.current.scrollTop = jarvisScrollRef.current.scrollHeight;
    }
  }, [tab, jarvisMessages]);

  const handleJarvisFileSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const [, data] = reader.result.split(",");
      setJarvisAttachment({ mediaType: file.type, data, name: file.name, previewUrl: reader.result });
    };
    reader.readAsDataURL(file);
  };

  // Jarvis/DUM-E інколи форматує відповідь у стилі markdown (**жирний текст**) — раніше
  // зірочки просто лишались літерально в бульбашці чату (React рендерить рядок як є, без
  // жодного парсингу). Замість того щоб просити модель НЕ виділяти зірками — робимо навпаки:
  // рендеримо **...** справді жирним. Навмисно без dangerouslySetInnerHTML (текст від AI —
  // не довіряємо як HTML): ділимо рядок регуляркою і повертаємо масив рядків/<strong>.
  const renderJarvisInline = (text) => {
    const parts = String(text ?? "").split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      return bold ? <strong key={i}>{bold[1]}</strong> : part;
    });
  };

  // GFM-таблиці (| Назва | Ціна |\n|---|---|\n| ... |) — порівняння постачальників чи прайси
  // від Jarvis раніше так і лишались сирим текстом з вертикальними рисками, який на вузькій
  // бульбашці чату розповзався в кашу. Розпізнаємо блок "рядок з | → рядок-роздільник з ---"
  // і рендеримо як звичайну <table>, решту тексту лишаємо як було (з переносами через
  // white-space:pre-wrap бульбашки, тому НЕ ручні <br/>, а просто той самий рядок цілим).
  const isJarvisTableSeparatorRow = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
  const splitJarvisTableRow = (line) => {
    let row = line.trim();
    if (row.startsWith("|")) row = row.slice(1);
    if (row.endsWith("|")) row = row.slice(0, -1);
    return row.split("|").map((cell) => cell.trim());
  };
  const renderJarvisText = (text) => {
    const lines = String(text ?? "").split("\n");
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      const isTableStart = lines[i].includes("|") && lines[i + 1] !== undefined && isJarvisTableSeparatorRow(lines[i + 1]);
      if (isTableStart) {
        const header = splitJarvisTableRow(lines[i]);
        let j = i + 2;
        const rows = [];
        while (j < lines.length && lines[j].includes("|") && lines[j].trim() !== "") {
          rows.push(splitJarvisTableRow(lines[j]));
          j++;
        }
        blocks.push({ type: "table", header, rows });
        i = j;
      } else {
        const start = i;
        while (
          i < lines.length &&
          !(lines[i].includes("|") && lines[i + 1] !== undefined && isJarvisTableSeparatorRow(lines[i + 1]))
        ) {
          i++;
        }
        blocks.push({ type: "text", text: lines.slice(start, i).join("\n") });
      }
    }
    return blocks.map((block, bi) =>
      block.type === "table" ? (
        <div key={bi} style={{ overflowX: "auto", margin: "6px 0" }}>
          <table style={{ borderCollapse: "collapse", fontSize: 12, minWidth: "100%" }}>
            <thead>
              <tr>
                {block.header.map((cell, ci) => (
                  <th
                    key={ci}
                    style={{
                      textAlign: "left",
                      padding: "4px 8px",
                      borderBottom: "1px solid var(--border)",
                      color: "var(--text-faint)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {renderJarvisInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{ padding: "4px 8px", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>
                      {renderJarvisInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <React.Fragment key={bi}>{renderJarvisInline(block.text)}</React.Fragment>
      )
    );
  };

  const sendJarvisMessage = async () => {
    const text = jarvisInput.trim();
    if (!text || jarvisSending) return;
    setJarvisSending(true);
    setJarvisError(null);
    setJarvisMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: "user", text, createdAt: new Date().toISOString() }]);
    setJarvisInput("");
    const attachment = jarvisAttachment;
    setJarvisAttachment(null);
    try {
      await api("/api/jarvis/message", {
        method: "POST",
        body: JSON.stringify({
          text,
          model: jarvisModel,
          effort: jarvisEffort,
          image: attachment ? { mediaType: attachment.mediaType, data: attachment.data } : undefined,
        }),
      });
      await loadJarvisMessages();
    } catch (e) {
      setJarvisError(e.message);
    } finally {
      setJarvisSending(false);
    }
  };

  return {
    addNote, clearNoteReminder, deleteNote, editingReminderDay, editingReminderError, editingReminderId,
    editingReminderTime, editingReminderVia, handleJarvisFileSelect, jarvisAttachment, jarvisEffort,
    jarvisFileInputRef, jarvisInput, jarvisModel, jarvisScrollRef, jarvisSending, newNoteRemindDay,
    newNoteRemindError, newNoteRemindTime, newNoteRemindVia, newNoteText, newNoteTitle, renderJarvisText,
    saveNoteReminder, sendJarvisMessage, setEditingReminderDay, setEditingReminderError, setEditingReminderId,
    setEditingReminderTime, setEditingReminderVia, setJarvisAttachment, setJarvisEffort, setJarvisInput,
    setJarvisModel, setNewNoteRemindDay, setNewNoteRemindTime, setNewNoteRemindVia, setNewNoteText,
    setNewNoteTitle,
  };
}
