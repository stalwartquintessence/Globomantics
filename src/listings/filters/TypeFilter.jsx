import TypeIcon from "./TypeIcon";

// Property types as checkbox cards: pick one or several. Each shows how
// many homes it would add, and types with none are disabled (unless
// already picked, so they can still be unpicked).
const TypeFilter = ({ types, counts, value, onChange, idPrefix }) => (
  <fieldset className="type-filter">
    <legend className="filter-section__title">Property type</legend>
    <div className="type-filter__grid">
      {types.map((type) => {
        const id = `${idPrefix}-type-${type}`;
        const checked = value.includes(type);
        const count = counts[type] ?? 0;
        return (
          <span key={type} className="type-card">
            <input
              type="checkbox"
              id={id}
              checked={checked}
              disabled={!checked && count === 0}
              onChange={() =>
                onChange(checked ? value.filter((t) => t !== type) : [...value, type])
              }
            />
            <label htmlFor={id}>
              <TypeIcon type={type} />
              <span className="type-card__name">{type}</span>{" "}
              <span className="type-card__count">
                {count}{" "}
                <span className="visually-hidden">{count === 1 ? "home" : "homes"}</span>
              </span>
            </label>
          </span>
        );
      })}
    </div>
  </fieldset>
);

export default TypeFilter;
