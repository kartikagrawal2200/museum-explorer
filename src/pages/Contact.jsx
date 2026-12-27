import { useState } from 'react';
import { Link } from 'react-router-dom';

const TOPICS = [
  'General question',
  'Wrong information',
  'Image or copyright concern',
  'Feedback',
  'Other',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [botcheck, setBotcheck] = useState(false);

  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Honeypot spam protection: silently pretend success if checked
    if (botcheck) {
      setStatus('success');
      setFeedback('Thank you! Your message has been sent.');
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !topic || !trimmedMessage) {
      setStatus('error');
      setFeedback('Please fill in all fields before sending.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_KEY;
    if (!accessKey) {
      setStatus('error');
      setFeedback(
        'The contact form is not configured right now. Please email kapex.support@gmail.com directly.'
      );
      return;
    }

    setStatus('sending');
    setFeedback('');

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: accessKey,
          name: trimmedName,
          email: trimmedEmail,
          subject: `Museum Explorer: ${topic}`,
          topic,
          message: trimmedMessage,
          botcheck: false,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setStatus('success');
        setFeedback('Thank you! Your message has been sent. We will get back to you soon.');
        setName('');
        setEmail('');
        setTopic('');
        setMessage('');
      } else {
        setStatus('error');
        setFeedback(
          result.message ||
            'Something went wrong while sending your message. Please try again or email kapex.support@gmail.com.'
        );
      }
    } catch {
      setStatus('error');
      setFeedback(
        'Could not send your message right now. Please check your connection or email kapex.support@gmail.com.'
      );
    }
  };

  return (
    <main className="ed-page contact-page">
      <div className="ed-inner contact-inner">
        <Link to="/" className="back-link ed-back">
          ← Back to all objects
        </Link>

        {/* 1. Heading */}
        <h1 className="ed-display-title contact-title">Contact us</h1>

        {/* 2. Description */}
        <p className="ed-lead contact-description">
          Museum Explorer helps you discover historical objects kept in museums. Have a
          question, found wrong information, or want to share feedback? Send us a message.
        </p>

        {/* 3. Support email */}
        <p className="contact-email-row">
          Email us directly at{' '}
          <a href="mailto:kapex.support@gmail.com" className="inline-accent-link">
            kapex.support@gmail.com
          </a>
        </p>

        {/* 4. Form matching reference screenshot in Ivory Gallery theme */}
        <section className="contact-form-card" aria-label="Send a message">
          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            {/* Honeypot spam protection (hidden from real visitors) */}
            <input
              type="checkbox"
              name="botcheck"
              checked={botcheck}
              onChange={(e) => setBotcheck(e.target.checked)}
              className="contact-honeypot"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />

            <div className="contact-field">
              <label htmlFor="contact-name" className="contact-sr-only">
                Your name
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                className="contact-input"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>

            <div className="contact-field">
              <label htmlFor="contact-email" className="contact-sr-only">
                Your email
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                className="contact-input"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="contact-field">
              <label htmlFor="contact-topic" className="contact-sr-only">
                Topic
              </label>
              <select
                id="contact-topic"
                name="topic"
                className={`contact-input contact-select ${!topic ? 'is-placeholder' : ''}`}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              >
                <option value="" disabled>
                  Choose an option
                </option>
                {TOPICS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field">
              <label htmlFor="contact-message" className="contact-sr-only">
                Your message
              </label>
              <textarea
                id="contact-message"
                name="message"
                className="contact-input contact-textarea"
                placeholder="Your message"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            {feedback && (
              <div
                className={`contact-status ${
                  status === 'success' ? 'is-success' : 'is-error'
                }`}
                role={status === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {feedback}
              </div>
            )}

            <div className="contact-submit-wrap">
              <button
                type="submit"
                className="contact-submit-btn"
                disabled={status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Send message'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
