import React from "react";
import { useState } from "react";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID = process.env.REACT_APP_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = process.env.REACT_APP_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = process.env.REACT_APP_EMAILJS_PUBLIC_KEY;

const emptyContact = { name: "", email: "", remarks: "" };

const Inquiry = ({ house }) => {
  const [contactInfo, setContactInfo] = useState(emptyContact);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const onChange = (e) => {
    setContactInfo({ ...contactInfo, [e.target.id]: e.target.value });
  };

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
    <form className="mt-2" onSubmit={onSubmit}>
      {house && <input type="hidden" name="house" value={house.address} />}
      <div className="form-group">
        <label htmlFor="name"> Name </label>
        <input
          id="name"
          type="text"
          placeholder="Name"
          value={contactInfo.name}
          onChange={onChange}
          className="form-control"
          name="name"
          required
        />
      </div>
      <div className="form-group">
        <label htmlFor="email"> Email </label>
        <input
          id="email"
          type="email"
          value={contactInfo.email}
          placeholder="Email"
          className="form-control"
          name="email"
          onChange={onChange}
          required
        />
      </div>
      <div className="form-group">
        <label htmlFor="remarks"> Remarks </label>
        <input
          id="remarks"
          type="text"
          value={contactInfo.remarks}
          className="form-control"
          placeholder="Remarks"
          name="remarks"
          onChange={onChange}
        />
      </div>
      <input
        type="submit"
        className="btn btn-primary mt-2"
        disabled={
          !contactInfo.name || !contactInfo.email || status === "sending"
        }
        value={status === "sending" ? "Sending…" : "Submit"}
      />
      <div role="status" aria-live="polite" className="mt-2">
        {status === "sent" && (
          <span className="text-success">Thanks! We'll be in touch.</span>
        )}
        {status === "error" && (
          <span className="text-danger">
            Sorry, your inquiry could not be sent. Please try again.
          </span>
        )}
      </div>
    </form>
  );
};

export default Inquiry;
