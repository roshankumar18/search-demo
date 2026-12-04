import { useEffect, useRef, useState } from "react";
import { ApiError, chat, currentChatId, loadHistory, newChatId } from "../lib/platform-api";
import type { ChatMessage, Product } from "../types/platform";
import { ProductTile } from "./ProductTile";

const EXAMPLES = [
  "Which sunscreen under ₹600 is good for oily skin?",
  "Build me a simple morning routine for dry skin",
  "What should I use for dark circles?",
  "Do you have a vitamin C serum?",
];

type Part = { kind: "text"; text: string } | { kind: "products"; title: string; ids: string[] };

/** Splits an answer into plain text and <ProductList title="..." ids="a,b"> tags. */
function parse(text: string): Part[] {
  const parts: Part[] = [];
  const tag = /<ProductList\s+([^>]*?)\/?>(?:\s*<\/ProductList>)?/g;
  let last = 0;
  for (const m of text.matchAll(tag)) {
    parts.push({ kind: "text", text: text.slice(last, m.index) });
    const attr = (name: string) => new RegExp(`${name}="([^"]*)"`).exec(m[1])?.[1] ?? "";
    parts.push({ kind: "products", title: attr("title"), ids: attr("ids").split(",").map((s) => s.trim()).filter(Boolean) });
    last = m.index + m[0].length;
  }
  // Hide a tag that is still arriving, so "<ProductLi" never flashes on screen.
  parts.push({ kind: "text", text: text.slice(last).replace(/<[^>]*$/, "") });
  return parts.filter((p) => p.kind === "products" || p.text.trim());
}

function Answer({ text, catalogue, onOpen }: { text: string; catalogue: Map<string, Product>; onOpen: (p: Product) => void }) {
  return (
    <>
      {parse(text).map((p, i) => {
        if (p.kind === "text") return <p key={i} className="whitespace-pre-wrap">{p.text.trim()}</p>;
        const found = p.ids.map((id) => catalogue.get(id)).filter((x): x is Product => !!x);
        if (!found.length) return null;
        return (
          <div key={i} className="-mx-1">
            {p.title && <p className="mb-2 px-1 text-sm font-semibold">{p.title}</p>}
            <div className="flex gap-3 overflow-x-auto px-1 pb-2">
              {found.map((f) => <div key={f.id} className="w-44 shrink-0"><ProductTile product={f} onOpen={onOpen} /></div>)}
            </div>
          </div>
        );
      })}
    </>
  );
}

export function ChatPanel({ open, onClose, catalogue, onOpenProduct }: {
  open: boolean; onClose: () => void; catalogue: Map<string, Product>; onOpenProduct: (p: Product) => void
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false); // sent, nothing streamed yet
  const [error, setError] = useState("");
  const chatId = useRef(currentChatId());
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { loadHistory(chatId.current).then((h) => h.length && setMessages((m) => (m.length ? m : h))); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages, waiting, error]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  async function send(text: string) {
    text = text.trim();
    if (!text || busy) return;
    setDraft(""); setError(""); setBusy(true); setWaiting(true);
    setMessages((m) => [...m, { role: "user", text }, { role: "assistant", text: "" }]);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      await chat(chatId.current, text, (piece) => {
        setWaiting(false);
        setMessages((m) => m.map((x, i) => (i === m.length - 1 ? { ...x, text: x.text + piece } : x)));
      }, ctl.signal);
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof ApiError ? e.message : "Sorry, I couldn't answer that just now.");
    } finally {
      setBusy(false); setWaiting(false); abort.current = null;
      // drop an assistant bubble that never got any text
      setMessages((m) => (m.at(-1)?.role === "assistant" && !m.at(-1)?.text ? m.slice(0, -1) : m));
    }
  }

  function reset() {
    abort.current?.abort();
    chatId.current = newChatId();
    setMessages([]); setError("");
  }

  return (
    <aside aria-label="Shop assistant"
      className={`${open ? "flex" : "hidden"} fixed inset-0 z-40 flex-col bg-white shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[420px] sm:border-l sm:border-stone-200`}>
      <header className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
        <h2 className="text-lg font-semibold">Shop assistant</h2>
        <div className="flex items-center gap-1">
          {messages.length > 0 && <button onClick={reset} className="rounded-full px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">New chat</button>}
          <button onClick={onClose} aria-label="Close assistant" className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l10 10M15 5L5 15" /></svg>
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
        {messages.length === 0 && (
          <div>
            <p className="mb-4 text-stone-600">Ask about products, ingredients or routines. Try one of these:</p>
            <div className="flex flex-col gap-2">
              {EXAMPLES.map((e) => (
                <button key={e} onClick={() => send(e)} className="rounded-2xl border border-stone-200 px-4 py-3 text-left text-sm hover:border-amber-500 hover:bg-amber-50">{e}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-amber-600 px-4 py-2.5 text-white">{m.text}</div>
          ) : (
            m.text && <div key={i} className="max-w-full space-y-3 text-[15px] leading-relaxed text-stone-800"><Answer text={m.text} catalogue={catalogue} onOpen={onOpenProduct} /></div>
          ),
        )}
        {waiting && (
          <div className="flex w-fit gap-1.5 rounded-2xl bg-stone-100 px-4 py-3" role="status" aria-label="Assistant is typing">
            {[0, 1, 2].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-stone-400" style={{ animationDelay: `${d * 120}ms` }} />)}
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end gap-2 border-t border-stone-200 p-4">
        <label htmlFor="chat-input" className="sr-only">Message the shop assistant</label>
        <textarea id="chat-input" ref={inputRef} rows={1} value={draft} placeholder="Ask a question"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft); } }}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-stone-300 px-4 py-2.5 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
        {busy ? (
          <button type="button" onClick={() => abort.current?.abort()} className="h-11 rounded-full border border-stone-300 px-5 font-medium hover:bg-stone-50">Stop</button>
        ) : (
          <button type="submit" disabled={!draft.trim()} className="h-11 rounded-full bg-amber-600 px-5 font-medium text-white hover:bg-amber-700 disabled:opacity-40">Send</button>
        )}
      </form>
    </aside>
  );
}
