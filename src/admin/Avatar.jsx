import { avatarColor, initials } from "./inboxUtils";

// A coloured circle with someone's initials, as in Gmail and Outlook. The
// name is always shown as text next to it, so the circle is decorative.
const Avatar = ({ name, colorKey, size = "md" }) => (
  <span
    className={`avatar avatar--${size}`}
    style={{ backgroundColor: avatarColor(colorKey ?? name) }}
    aria-hidden="true"
  >
    {initials(name)}
  </span>
);

export default Avatar;
