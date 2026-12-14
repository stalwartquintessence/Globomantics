import { BEDROOM_OPTIONS } from "../../filters";

// A segmented control built from native radio buttons, so arrow keys move
// between options and screen readers announce "2 of 6".
const BedroomsFilter = ({ value, onChange, idPrefix }) => {
  const options = [null, ...BEDROOM_OPTIONS];
  return (
    <fieldset className="segmented">
      <legend className="filter-section__title">Bedrooms</legend>
      <div className="segmented__options">
        {options.map((n) => {
          const id = `${idPrefix}-beds-${n ?? "any"}`;
          return (
            <span key={id} className="segmented__option">
              <input
                type="radio"
                id={id}
                name={`${idPrefix}-beds`}
                checked={value === n}
                onChange={() => onChange(n)}
              />
              <label htmlFor={id}>
                {n ? (
                  <>
                    {n}+{" "}
                    <span className="visually-hidden">bedrooms</span>
                  </>
                ) : (
                  "Any"
                )}
              </label>
            </span>
          );
        })}
      </div>
    </fieldset>
  );
};

export default BedroomsFilter;
