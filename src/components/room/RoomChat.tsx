"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useCopy } from "@/lib/i18n";
import { CHAT_LENGTH, type ChatLine } from "@/lib/rooms/types";
import { playSound } from "@/lib/sound";
import { COMMON } from "@/lib/strings";
import { ROOM_COPY, useRoomValue } from "./room";

const nameColor = (team: ChatLine["team"]) => (team === "red" ? "text-red-team" : team === "blue" ? "text-blue-team" : "text-gold");

/** Lines and a field to write in. Stays at the newest line. */
export function ChatPanel({ className = "", autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const t = useCopy(ROOM_COPY);
  const { view, me, send } = useRoomValue();
  const [text, setText] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const last = view.chat[view.chat.length - 1]?.id;

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [last]);

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <ul ref={list} className="scroll-thin min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain" aria-live="polite">
        {view.chat.length === 0 && <li className="text-haze">{t.quiet}</li>}
        {view.chat.map((line) => (
          <li key={line.id} className="leading-snug [overflow-wrap:anywhere]">
            <span className={`font-bold ${line.from === me.id ? "text-washi" : nameColor(line.team)}`}>{line.name}</span> <span className="text-ivory/90">{line.text}</span>
          </li>
        ))}
      </ul>
      {view.canTalk ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const said = text.trim();
            if (!said) return;
            setText("");
            playSound("tap");
            if (!(await send({ op: "chat", text: said }))) setText((now) => now || said);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={CHAT_LENGTH}
            placeholder={t.write}
            aria-label={t.write}
            autoComplete="off"
            enterKeyHint="send"
            autoFocus={autoFocus}
            className="field min-w-0 flex-1"
          />
          <button type="submit" disabled={!text.trim()} className="plate plate--secondary plate--sm !min-h-12">
            {t.send}
          </button>
        </form>
      ) : (
        <p className="mt-3 text-sm font-bold text-haze">{t.noTalk[view.game]}</p>
      )}
    </div>
  );
}

/** A slim bar at the foot of the screen that opens upward into the team's chat. */
export function ChatBar() {
  const t = useCopy(ROOM_COPY);
  const c = useCopy(COMMON);
  const { view, me } = useRoomValue();
  const [open, setOpen] = useState(false);
  const last = view.chat[view.chat.length - 1];
  const [seen, setSeen] = useState(last?.id ?? 0);
  if (open && last && last.id !== seen) setSeen(last.id);
  const [typing, setTyping] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const unread = open ? 0 : view.chat.filter((l) => l.id > seen && l.from !== me.id).length;

  const toggle = () => {
    playSound("tap");
    // A phone would cover the chat with its keyboard right away.
    setTyping(window.matchMedia("(hover: hover)").matches);
    setOpen(!open);
  };

  useEffect(() => {
    if (unread) playSound("tap");
  }, [unread]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const title = last?.team ?? (view.game === "impostor" || view.game === "kitsune" || view.play?.pub.phase.kind === "over" ? null : me.team);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] sm:px-4">
      <div ref={bar} className={`float-bar pointer-events-auto mx-auto max-w-2xl ${open ? "" : "short:mr-0 short:max-w-[13rem]"}`}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
              <ChatPanel className="h-[min(46svh,22rem)] px-4 pb-3 pt-4 sm:px-5" autoFocus={typing} />
            </motion.div>
          )}
        </AnimatePresence>
        <button type="button" onClick={toggle} aria-expanded={open} className="flex h-12 w-full items-center gap-3 px-4 text-left sm:px-5">
          <span className="shrink-0 font-display text-washi">{title ? t.teamChat(c.teamShort[title]) : t.chat}</span>
          {!open && last && (
            <span className="min-w-0 flex-1 truncate text-sm text-haze">
              {last.name}: {last.text}
            </span>
          )}
          <span className="ml-auto shrink-0 text-sm font-bold text-gold">{open ? c.close : unread > 0 ? unread : ""}</span>
        </button>
      </div>
    </div>
  );
}
