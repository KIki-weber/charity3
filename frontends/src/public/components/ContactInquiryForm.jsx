import { useState } from 'react';

const CONTACT_EMAIL = 'pldevelopmentorg@gmail.com';

export default function ContactInquiryForm({ contact }) {
  const [prepared, setPrepared] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const subject = `Website inquiry from ${name}`;
    const body = `Name: ${name}\r\nEmail: ${email}\r\n\r\nMessage:\r\n${message}`;
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoUrl;
    setPrepared(true);
  };

  return (
    <div className="contact-form panel-box">
      <h3>{contact.formTitle}</h3>
      <form onSubmit={handleSubmit}>
        <input
          name="name"
          type="text"
          placeholder="Full name"
          aria-label="Full name"
          autoComplete="name"
          required
        />
        <input
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
        />
        <textarea
          name="message"
          placeholder="Message"
          aria-label="Message"
          rows="5"
          required
        />
        <button type="submit" className="primary-btn full-width">
          {contact.submit}
        </button>
        {prepared && (
          <p className="success-note" role="status">
            Your email app should open with the inquiry prepared. Select Send to deliver it to {CONTACT_EMAIL}.
          </p>
        )}
      </form>
    </div>
  );
}
