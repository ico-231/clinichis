import { useMemo, useRef, useState } from "react";
import { Check, PlusCircle, Search, X } from "lucide-react";
import { Popover } from "@/components/ui/Popover";
import { ICD10, ICD_SEARCH_ALIASES } from "@/store/icd10";
import { normalizeText } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Section, type DraftUpdate } from "./ExamSections";
import type { ExamDraft } from "./examDraft";
import type { Diagnosis } from "@/store/types";

/** Chẩn đoán tự do so theo chữ đã gọn khoảng trắng, không phân biệt hoa thường ("Sốt cao" = "sốt  cao") */
const freeKey = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");

const sameDx = (a: Diagnosis, b: Diagnosis) =>
  a.code ? a.code === b.code : !b.code && freeKey(a.name) === freeKey(b.name);

/** Chẩn đoán ICD-10 trong màn khám */
export function DiagnosisSection({ draft, update }: { draft: ExamDraft; update: DraftUpdate }) {
  return (
    <Section id="sec-diagnosis" title="Chẩn đoán">
      <DiagnosisInput value={draft.diagnoses} onChange={(diagnoses) => update({ diagnoses })} />
    </Section>
  );
}

/** Ô chọn chẩn đoán ICD-10: tìm theo mã hoặc tên (không dấu), cho phép thêm chẩn đoán tự do */
export function DiagnosisInput({
  value,
  onChange,
  placeholder = "Tìm hoặc thêm chẩn đoán (ICD-10)",
  ariaLabel,
  compact,
}: {
  value: Diagnosis[];
  onChange: (v: Diagnosis[]) => void;
  placeholder?: string;
  /** Tên đọc cho trình đọc màn hình khi có nhiều ô chẩn đoán cùng chữ gợi ý (mặc định: chữ gợi ý) */
  ariaLabel?: string;
  /** Bố cục dọc gọn (dùng trong form bệnh án) */
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  /** Dòng đang tô trong danh sách; -1 = chưa tô dòng nào (ô trống: Enter không chọn ngầm một mã bất kỳ) */
  const [active, setActive] = useState(-1);
  const anchorRef = useRef<HTMLDivElement>(null);
  /** Đã chọn mã từ kết quả của chữ đang tìm: đóng danh sách thì xoá chữ (chữ chưa dùng thì giữ để thêm tự do) */
  const usedQuery = useRef(false);
  const selected = value;
  const close = () => {
    setOpen(false);
    setActive(-1);
    if (usedQuery.current) setQuery("");
    usedQuery.current = false;
  };

  const results = useMemo(() => {
    const q = normalizeText(query);
    const list = q ? ICD10.filter((d) => normalizeText(`${d.code} ${d.name} ${ICD_SEARCH_ALIASES[d.code] ?? ''}`).includes(q)) : ICD10;
    return list.slice(0, 40);
  }, [query]);

  const toggle = (d: Diagnosis) => {
    usedQuery.current = true;
    onChange(
      selected.some((x) => sameDx(x, d)) ? selected.filter((x) => !sameDx(x, d)) : [...selected, d],
    );
  };
  const addFreeText = () => {
    const name = query.trim().replace(/\s+/g, " ");
    if (!name) return;
    if (!selected.some((x) => !x.code && freeKey(x.name) === freeKey(name)))
      onChange([...selected, { code: "", name }]);
    setQuery("");
  };

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-2",
        !compact && "gap-3 md:grid-cols-[minmax(240px,1fr)_2fr]",
      )}
    >
      <div ref={anchorRef} className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-4" />
        <input
          aria-label={ariaLabel ?? placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            usedQuery.current = false;
            setActive(e.target.value.trim() ? 0 : -1);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            if (!query.trim()) setActive(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              // Danh sách đang đóng (đã chọn xong / bấm ra ngoài): Enter chỉ mở lại, không chọn ngầm mã đầu danh sách
              if (!open) return setOpen(true);
              const pick = active >= 0 ? results[active] : undefined;
              if (pick) {
                toggle(pick);
                setQuery("");
                setActive(-1);
                usedQuery.current = false;
              } else addFreeText();
            } else if (e.key === "Tab") {
              close();
            }
          }}
          placeholder={placeholder}
          className="h-9 w-full pr-3 pl-9 rounded-md border border-line-strong bg-surface text-[13px] text-ink outline-none transition placeholder:text-ink-4 hover:border-ink-5 focus:border-brand focus:ring-2 focus:ring-brand/15"
        />
        <Popover
          open={open}
          onClose={close}
          anchorRef={anchorRef}
          matchWidth
          className="py-1"
        >
          <ul className="max-h-72 w-[min(520px,90vw)] overflow-auto" role="listbox">
            {results.map((d, i) => {
              const isSel = selected.some((x) => sameDx(x, d));
              return (
                <li key={d.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSel}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => toggle(d)}
                    className={cn(
                      "flex w-full items-start gap-2 px-3 py-1.5 text-left text-[13px]",
                      i === active && "bg-subtle",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                        isSel ? "border-brand bg-brand text-white" : "border-line-strong",
                      )}
                    >
                      {isSel && <Check className="h-3 w-3" />}
                    </span>
                    <span>
                      <b className="font-semibold text-ink">{d.code}</b> – {d.name}
                    </span>
                  </button>
                </li>
              );
            })}
            {query.trim() && (
              <li className="border-t border-line-soft">
                <button
                  type="button"
                  onClick={addFreeText}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-brand-ink hover:bg-brand-tint"
                >
                  <PlusCircle className="h-4 w-4" />
                  Thêm chẩn đoán “{query.trim()}” (không mã ICD)
                </button>
              </li>
            )}
          </ul>
        </Popover>
      </div>

      <div
        className={cn(
          "flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-dashed px-2 py-1.5",
          selected.length ? "border-line" : "border-line-strong",
        )}
      >
        {selected.length === 0 ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 text-[13px] text-ink-4"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Thêm chẩn đoán
          </button>
        ) : (
          selected.map((d, i) => (
            <span
              key={`${d.code}-${d.name}`}
              className={cn(
                "inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px]",
                i === 0
                  ? "bg-brand-tint text-brand-ink ring-1 ring-brand-line"
                  : "bg-subtle text-ink",
              )}
            >
              {i === 0 && (
                <span className="rounded bg-brand px-1 text-[10px] font-semibold text-white uppercase">
                  Chính
                </span>
              )}
              <span className="truncate">
                {d.code ? <b>{d.code}</b> : null} {d.name}
              </span>
              <button
                type="button"
                onClick={() => toggle(d)}
                className="-my-1 grid h-6 w-6 place-items-center rounded-md text-ink-4 hover:bg-danger-soft hover:text-danger-ink"
                aria-label={`Bỏ ${d.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
