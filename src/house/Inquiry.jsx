import { useEffect, useRef, useState } from "react";
import { submitInquiry } from "../supabase";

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
  const thanksRef = useRef(null);

  // The send button disappears with the form, so move focus to the
  // thank-you message; screen readers then read it out.
  useEffect(() => {
    if (status === "sent") thanksRef.current?.focus();
  }, [status]);

  const onChange = (e) => {
    setContactInfo({ ...contactInfo, [e.target.name]: e.target.value });
  };

  // Name and email are `required`, so the browser blocks submission and
  // points at the first empty field before this runs.
  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const fields = new FormData(e.target);
      const result = await submitInquiry({
        name: fields.get("name"),
        email: fields.get("email"),
        message: fields.get("message"),
        houseId: house?.id,
        houseAddress: house?.address,
        page: window.location.href,
        website: fields.get("website"),
      });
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

  const sent = status === "sent";

  // Once sent, the thank-you message covers the form. The form stays
  // underneath, invisible and unusable, so the card keeps its height. None
  // of this is saved, so reloading the page brings back an empty form for
  // another inquiry or to correct a mistake.
  return (
    <div className="inquiry">
      <div className="inquiry-body" inert={sent} aria-hidden={sent || undefined}>
        <p className="contact-hint">
          Send a message and we&apos;ll get back to you by email.
        </p>
        <form className="inquiry-form" onSubmit={onSubmit} aria-labelledby={labelledBy}>
          {/* Honeypot: hidden from people and screen readers; bots fill it in
              and the database quietly drops those submissions. */}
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
          <div className="field field--grow">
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
            {status === "error" && (
              <p className="form-status--error">{ERRORS[errorKey]}</p>
            )}
          </div>
        </form>
      </div>
      {sent && (
        <div
          ref={thanksRef}
          id="inquiry-thanks"
          className="inquiry-thanks"
          role="status"
          tabIndex={-1}
        >
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
            <circle cx="20" cy="20" r="20" fill="currentColor" />
            <path d="m12 20.5 5.5 5.5L28 15" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="inquiry-thanks-title">Thanks! We&apos;ll be in touch.</p>
        </div>
      )}
    </div>
  );
};

export default Inquiry;
