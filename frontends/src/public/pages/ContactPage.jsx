import ContactInquiryForm from '../components/ContactInquiryForm';

export default function ContactPage({ content }) {
  return (
    <section className="section-block page-intro contact-page">
      <div className="section-heading center">
        <span className="kicker">Get in touch</span>
        <h1>{content.contact.title}</h1>
      </div>

      <div className="contact-layout">
        <div className="contact-info panel-box">
          <p>{content.contact.intro}</p>

          <div className="contact-list">
            <a href={`mailto:${content.contact.email}`}>{content.contact.email}</a>
            {content.contact.phone.map((phone) => (
              <a key={phone} href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
            ))}
            <span>{content.contact.address}</span>
          </div>

          <div className="social-links">
            {content.social.map((social) => (
              <a key={social.name} href={social.href} target="_blank" rel="noreferrer">
                {social.name}
              </a>
            ))}
          </div>
        </div>

        <ContactInquiryForm contact={content.contact} />
      </div>

      <div className="map-wrap panel-box">
        <iframe
          title="Org location map"
          src="https://www.google.com/maps?q=Addis%20Ababa,%20Ethiopia&z=12&output=embed"
          loading="lazy"
          allowFullScreen
        />
      </div>
    </section>
  );
}
