import { useState } from "react";
import { PRICE_STEPS, formatShortPrice } from "../../filters";
import { formatPrice } from "../../format";

// Slider positions 0..S. Position i is PRICE_STEPS[i]; the extra last
// position, S, means "no upper limit".
const S = PRICE_STEPS.length;

const minIndexFor = (minPrice) => {
  if (!minPrice) return 0;
  let i = 0;
  while (i + 1 < S && PRICE_STEPS[i + 1] <= minPrice) i++;
  return i;
};

const maxIndexFor = (maxPrice) => {
  if (!maxPrice) return S;
  const i = PRICE_STEPS.findIndex((p) => p >= maxPrice);
  return i === -1 ? S : Math.max(i, 1);
};

const parseAmount = (text) => {
  const digits = text.replace(/[^\d]/g, "");
  const n = parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

// A money field: shows the committed value nicely formatted, and keeps
// what you type as a draft until you press Enter or leave the field.
const PriceInput = ({ id, label, placeholder, value, onCommit }) => {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const formatted = value ? formatPrice(value) : "";
  return (
    <div className="price-input">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="done"
        placeholder={placeholder}
        value={editing ? draft : formatted}
        onFocus={() => setDraft(formatted)}
        onChange={(e) => {
          setEditing(true);
          setDraft(e.target.value);
        }}
        onBlur={() => {
          if (editing) onCommit(draft);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (editing) onCommit(draft);
            setEditing(false);
          }
        }}
      />
    </div>
  );
};

// Price range: a histogram of the homes in view, a two-handle slider and
// exact minimum/maximum fields. Every control is a native input with a
// label, so it works with keyboard, touch and screen readers.
const PriceFilter = ({ houses, minPrice, maxPrice, onChange, idPrefix }) => {
  const lo = minIndexFor(minPrice);
  const hi = Math.max(maxIndexFor(maxPrice), lo + 1);

  // One bar per slider step: homes priced from this stop up to the next.
  const buckets = PRICE_STEPS.map((from, i) => {
    const to = PRICE_STEPS[i + 1] ?? Infinity;
    return houses.filter((h) => h.price >= from && h.price < to).length;
  });
  const tallest = Math.max(1, ...buckets);

  const setMin = (index) => {
    const i = Math.min(index, hi - 1);
    onChange({ minPrice: i === 0 ? null : PRICE_STEPS[i] }, { replace: true });
  };
  const setMax = (index) => {
    const i = Math.max(index, lo + 1);
    onChange({ maxPrice: i >= S ? null : PRICE_STEPS[i] }, { replace: true });
  };

  // Typed amounts are kept exactly; the slider shows the nearest stop.
  const commitMin = (text) => {
    const n = parseAmount(text);
    onChange({ minPrice: n, ...(n && maxPrice && maxPrice <= n ? { maxPrice: null } : {}) });
  };
  const commitMax = (text) => {
    const n = parseAmount(text);
    onChange({ maxPrice: n && (!minPrice || n > minPrice) ? n : null });
  };
  const minText = minPrice ? `Minimum ${formatShortPrice(minPrice)}` : "No minimum";
  const maxText = maxPrice ? `Maximum ${formatShortPrice(maxPrice)}` : "No maximum";

  return (
    <fieldset className="price-filter">
      <legend className="filter-section__title">Price range</legend>
      <p className="filter-section__hint">Asking price, in US dollars</p>

      <div className="price-histogram" aria-hidden="true">
        {buckets.map((count, i) => (
          <span
            key={PRICE_STEPS[i]}
            className={i >= lo && i < hi ? "price-histogram__bar is-in-range" : "price-histogram__bar"}
            style={{ blockSize: `${(count / tallest) * 100}%` }}
          />
        ))}
      </div>

      <div
        className="price-slider"
        style={{ "--lo": `${(lo / S) * 100}%`, "--hi": `${(hi / S) * 100}%` }}
      >
        <span className="price-slider__track" aria-hidden="true">
          <span className="price-slider__fill" />
        </span>
        <input
          type="range"
          className={`price-slider__input ${lo > S / 2 ? "is-on-top" : ""}`}
          min={0}
          max={S}
          step={1}
          value={lo}
          onChange={(e) => setMin(Number(e.target.value))}
          aria-label="Minimum price"
          aria-valuetext={minText}
        />
        <input
          type="range"
          className="price-slider__input"
          min={0}
          max={S}
          step={1}
          value={hi}
          onChange={(e) => setMax(Number(e.target.value))}
          aria-label="Maximum price"
          aria-valuetext={maxText}
        />
      </div>

      <div className="price-inputs">
        <PriceInput
          id={`${idPrefix}-min-price`}
          label="Minimum"
          placeholder="No min"
          value={minPrice}
          onCommit={commitMin}
        />
        <span className="price-inputs__dash" aria-hidden="true">
          –
        </span>
        <PriceInput
          id={`${idPrefix}-max-price`}
          label="Maximum"
          placeholder="No max"
          value={maxPrice}
          onCommit={commitMax}
        />
      </div>
    </fieldset>
  );
};

export default PriceFilter;
