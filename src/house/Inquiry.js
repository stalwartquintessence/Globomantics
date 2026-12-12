import React from "react";
import { useState } from "react";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID = process.env.REACT_APP_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = process.env.REACT_APP_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = process.env.REACT_APP_EMAILJS_PUBLIC_KEY;

const Inquiry = () => {
  const [contactInfo, setContactInfo] = useState({
    name: "",
    email: "",
    remarks: "",
  });

  const onChange = (e) => {
    setContactInfo({ ...contactInfo, [e.target.id]: e.target.value });
  };

  const onSubmit = (e) => {
    e.preventDefault();

    emailjs
      .sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, e.target, {
        publicKey: EMAILJS_PUBLIC_KEY,
      })
      .then(
        () => {},
        (error) => {
          console.error("Inquiry could not be sent", error);
        }
      );

    e.target.reset();
  };

  return (
    <form className="mt-2" onSubmit={onSubmit}>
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
        disabled={!contactInfo.name || !contactInfo.email}
        value="Submit"
      />
    </form>
  );
};

export default Inquiry;
