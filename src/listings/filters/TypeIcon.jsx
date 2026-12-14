// Simple line icons for each property type. Decorative: the type name is
// always shown next to them.
const PATHS = {
  House: "M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5",
  Townhouse: "M2.5 11 7 7l4.5 4M12.5 11 17 7l4.5 4M4 10v9h15.5M15 10v9M7 19v-4M17 19v-4",
  Cottage: "M4 12 12 5.5l8 6.5M6 10.5V19h12v-8.5M15.5 8V5h2v4.6M10.5 19v-4h3v4",
  Villa: "M3 10h18L12 4.5zM5 10v9M9 10v9M15 10v9M19 10v9M3 19h18",
  Farmhouse: "M3 12 7 6h10l4 6M5 11v8h14v-8M9.5 19v-5h5v5M9.5 14l5 5M14.5 14l-5 5",
  Manor: "M2.5 19h19M4 19V8.5L6.5 6 9 8.5V19M15 19V8.5L17.5 6 20 8.5V19M9 12h6M11 19v-4h2v4",
  Chalet: "M2.5 13 12 4l9.5 9M5 11v8h14v-8M7.5 14h9M12 14v5",
  Cabin: "M3 19 12 5l9 14M7.5 19h9M9.5 15.5h5M11 12h2",
  Apartment: "M6 20V4h12v16M4 20h16M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M9 14.5h1.5M13.5 14.5H15M11 20v-2.5h2V20",
};

const TypeIcon = ({ type }) => (
  <svg
    className="type-icon"
    width="28"
    height="28"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d={PATHS[type] ?? PATHS.House}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default TypeIcon;
