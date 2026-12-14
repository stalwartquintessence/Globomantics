import { useState } from "react";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

const emptyContact = { name: "", email: "", remarks: "" };

const Inquiry = ({ house, labelledBy }) => {
  const [contactInfo, setContactInfo] = useState(emptyContact);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const onChange = (e) => {
    setContactInfo({ ...contactInfo, [e.target.name]: e.target.value });
  };

  // Name and email are `required`, so the browser blocks submission and
  // points at the first empty field before this runs.
  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      await emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, e.target, {
        publicKey: EMAILJS_PUBLIC_KEY,
      });
      setContactInfo(emptyContact);
      setStatus("sent");
    } catch (error) {
      console.error("Inquiry could not be sent", error);
      setStatus("error");
    }
  };

  return (
    <form className="inquiry-form" onSubmit={onSubmit} aria-labelledby={labelledBy}>
      {house && <input type="hidden" name="house" value={house.address} />}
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
        <label htmlFor="remarks">
          Message <span className="field-optional">(optional)</span>
        </label>
        <textarea
          id="remarks"
          name="remarks"
          rows={3}
          value={contactInfo.remarks}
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
          <p className="form-status--error">
            Sorry, your inquiry could not be sent. Please try again.
          </p>
        )}
      </div>
    </form>
  );
};

export default Inquiry;
