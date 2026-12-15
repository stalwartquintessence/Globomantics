import { useState } from "react";

// The Google Apps Script web app that emails inquiries to the site owner's
// Gmail (see integrations/gmail-inquiries). Set at build time; the owner's
// address is never part of the site.
const INQUIRY_URL = import.meta.env.VITE_INQUIRY_URL;

const emptyContact = { name: "", email: "", message: "" };

const ERRORS = {
  invalid: "Please check your name and email address, then try again.",
  busy: "We're getting a lot of inquiries right now. Please try again in a minute.",
  default: "Sorry, your inquiry could not be sent. Please try again.",
};

const Inquiry = ({ house, labelledBy }) => {
  const [contactInfo, setContactInfo] = useState(emptyContact);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [errorKey, setErrorKey] = useState("default");

  const onChange = (e) => {
    setContactInfo({ ...contactInfo, [e.target.name]: e.target.value });
  };

  // Name and email are `required`, so the browser blocks submission and
  // points at the first empty field before this runs.
  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      if (!INQUIRY_URL) throw new Error("VITE_INQUIRY_URL is not set");
      const fields = new FormData(e.target);
      fields.set("page", window.location.href);
      // URL-encoded form data is a "simple" request: no CORS preflight,
      // which Apps Script web apps don't answer.
      const response = await fetch(INQUIRY_URL, {
        method: "POST",
        body: new URLSearchParams(fields),
      });
      const result = await response.json();
      if (!result.ok) {
        setErrorKey(ERRORS[result.error] ? result.error : "default");
        setStatus("error");
        return;
      }
      setContactInfo(emptyContact);
      setStatus("sent");
    } catch (error) {
      console.error("Inquiry could not be sent", error);
      setErrorKey("default");
      setStatus("error");
    }
  };

  return (
    <form className="inquiry-form" onSubmit={onSubmit} aria-labelledby={labelledBy}>
      {house && <input type="hidden" name="house" value={house.address} />}
      {/* Honeypot: hidden from people and screen readers; bots fill it in
          and the script ignores those submissions. */}
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          enterKeyHint="next"
          value={contactInfo.name}
          onChange={onChange}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          value={contactInfo.email}
          onChange={onChange}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="message">
          Message <span className="field-optional">(optional)</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          value={contactInfo.message}
          onChange={onChange}
        />
      </div>
      <button
        type="submit"
        className="button button--block"
        disabled={status === "sending"}
      >
        {status === "sending" ? "Sending…" : "Send inquiry"}
      </button>
      <div role="status" aria-live="polite" className="form-status">
        {status === "sent" && (
          <p className="form-status--success">Thanks! We'll be in touch.</p>
        )}
        {status === "error" && (
          <p className="form-status--error">{ERRORS[errorKey]}</p>
        )}
      </div>
    </form>
  );
};

export default Inquiry;
