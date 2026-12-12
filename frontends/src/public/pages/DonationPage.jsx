import { useEffect, useState } from 'react';

import api from '../../services/api';

const PRESET_AMOUNTS = [100, 250, 500, 1000];

export default function DonationPage({ content }) {
  const [challenges, setChallenges] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loadingChallenges, setLoadingChallenges] = useState(true);
  const [challengeError, setChallengeError] = useState('');
  const [paymentMethods, setPaymentMethods] = useState(['Telebirr']);
  const [paymentMode, setPaymentMode] = useState('checkout');
  const [paymentMethod, setPaymentMethod] = useState('Telebirr');
  const [selectedAmount, setSelectedAmount] = useState('250');
  const [customAmount, setCustomAmount] = useState('');
  const [supportTarget, setSupportTarget] = useState('organization');
  const [receiptChannels, setReceiptChannels] = useState([]);
  const [donor, setDonor] = useState({ name: '', phone: '' });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [recoveryReceiptToken, setRecoveryReceiptToken] = useState('');
  const [challengeForm, setChallengeForm] = useState({
    title: '',
    beneficiaryName: '',
    story: '',
    goalAmount: '',
    contactEmail: '',
    contactPhone: '',
  });
  const [challengeSubmitting, setChallengeSubmitting] = useState(false);
  const [challengeMessage, setChallengeMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/fundraising-challenges'),
      api.get('/public/programs'),
      api.get('/public/projects'),
      api.get('/payments/methods'),
    ])
      .then(([challengeResponse, programResponse, projectResponse, methodResponse]) => {
        if (!active) return;
        setChallenges(challengeResponse.data);
        setPrograms(programResponse.data.filter((item) => item.status === 'active'));
        setProjects(projectResponse.data.filter((item) => item.status === 'active'));
        const methods = methodResponse.data.directPaymentMethods || [];
        if (methods.length) {
          setPaymentMethods(methods);
          setPaymentMethod((current) => methods.includes(current) ? current : methods[0]);
        }
      })
      .catch(() => {
        if (active) setChallengeError('Donation destinations could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (active) setLoadingChallenges(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateDonor = (event) => {
    setDonor((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const toggleReceiptChannel = (channel) => {
    setReceiptChannels((current) => current.includes(channel)
      ? current.filter((value) => value !== channel)
      : [...current, channel]);
  };

  const startCheckout = async (event) => {
    event.preventDefault();
    setCheckoutLoading(true);
    setCheckoutError('');
    setRecoveryReceiptToken('');

    try {
      const { data } = await api.post('/payments/donations', {
        amount: selectedAmount === 'custom' ? customAmount : selectedAmount,
        donorName: donor.name,
        donorPhone: donor.phone,
        receiptChannels,
        supportTarget,
        paymentMode,
        ...(paymentMode === 'direct' ? { paymentMethod } : {}),
      });
      if (data.paymentMode === 'direct') {
        window.location.assign(`/receipt/${data.receiptToken}`);
      } else {
        window.location.assign(data.checkoutUrl);
      }
    } catch (error) {
      const responseMessage = error.response?.data?.message;
      const fallbackMessage = error.response
        ? `Payment request failed with HTTP ${error.response.status}. Check the backend logs for details.`
        : 'Cannot reach the payment service. Check that the backend is running and the frontend API URL is correct.';
      setCheckoutError(responseMessage || fallbackMessage);
      setRecoveryReceiptToken(error.response?.data?.receiptToken || '');
      setCheckoutLoading(false);
    }
  };

  const submitChallenge = async (event) => {
    event.preventDefault();
    setChallengeSubmitting(true);
    setChallengeMessage('');

    try {
      const { data } = await api.post('/fundraising-challenges', challengeForm);
      setChallengeMessage(data.message);
      setChallengeForm({
        title: '',
        beneficiaryName: '',
        story: '',
        goalAmount: '',
        contactEmail: '',
        contactPhone: '',
      });
    } catch (error) {
      setChallengeMessage(error.response?.data?.message || 'Unable to submit the fundraiser. Please try again.');
    } finally {
      setChallengeSubmitting(false);
    }
  };

  return (
    <section className="section-block page-intro donation-page">
      <div className="section-heading center">
        <span className="kicker">Support</span>
        <h1>{content.donate.title}</h1>
        <p>{content.donate.message}</p>
      </div>

      <div className="donation-layout">
        <form className="panel-box donation-form" onSubmit={startCheckout}>
          <div>
            <span className="kicker">Make a difference</span>
            <h2>Choose where your donation goes</h2>
          </div>

          <label className="donation-field">
            Fund
            <select value={supportTarget} onChange={(event) => setSupportTarget(event.target.value)}>
              <option value="organization">General charity support</option>
              {programs.length > 0 && (
                <optgroup label="Organization programs">
                  {programs.map((program) => (
                    <option key={`program-${program.id}`} value={`program:${program.id}`}>{program.programName}</option>
                  ))}
                </optgroup>
              )}
              {projects.length > 0 && (
                <optgroup label="Organization projects">
                  {projects.map((project) => (
                    <option key={`project-${project.id}`} value={`project:${project.id}`}>{project.projectName}</option>
                  ))}
                </optgroup>
              )}
              {challenges.length > 0 && (
                <optgroup label="Community fundraisers">
                  {challenges.map((challenge) => (
                    <option key={challenge.id} value={`fundraiser:${challenge.slug}`}>{challenge.title}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

          {loadingChallenges && <p role="status">Loading current fundraisers...</p>}
          {challengeError && <p className="form-message error" role="alert">{challengeError}</p>}

          <fieldset className="donation-amount-options">
            <legend>Select an amount (ETB)</legend>
            <div className="donation-amount-grid">
              {PRESET_AMOUNTS.map((amount) => (
                <button
                  type="button"
                  key={amount}
                  className={selectedAmount === String(amount) ? 'donation-amount selected' : 'donation-amount'}
                  aria-pressed={selectedAmount === String(amount)}
                  onClick={() => setSelectedAmount(String(amount))}
                >
                  {amount.toLocaleString()} ETB
                </button>
              ))}
              <button
                type="button"
                className={selectedAmount === 'custom' ? 'donation-amount selected' : 'donation-amount'}
                aria-pressed={selectedAmount === 'custom'}
                onClick={() => setSelectedAmount('custom')}
              >
                Other amount
              </button>
            </div>
          </fieldset>
          <fieldset className="donation-receipt-options">
            <legend>Payment method</legend>
            <label>
              <input
                type="radio"
                name="paymentMode"
                value="checkout"
                checked={paymentMode === 'checkout'}
                onChange={() => setPaymentMode('checkout')}
              />
              Secure hosted checkout
            </label>
            <label>
              <input
                type="radio"
                name="paymentMode"
                value="direct"
                checked={paymentMode === 'direct'}
                onChange={() => setPaymentMode('direct')}
              />
              Request payment on my phone
            </label>
          </fieldset>
          {paymentMode === 'direct' && (
            <label className="donation-field">
              Wallet payment provider
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} required>
                {paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}
              </select>
              <span>Approve the request on your phone. The receipt is marked paid only after SantimPay confirms it.</span>
            </label>
          )}
          {selectedAmount === 'custom' && (
            <label className="donation-field">
              Custom amount (ETB)
              <input
                type="number"
                min="1"
                max="10000000"
                step="0.01"
                value={customAmount}
                onChange={(event) => setCustomAmount(event.target.value)}
                required
              />
            </label>
          )}

          <div className="donation-contact-grid">
            <label className="donation-field">
              Your name
              <input name="name" autoComplete="name" value={donor.name} onChange={updateDonor} required maxLength="120" />
            </label>
            <label className="donation-field">
              Phone (required for direct payment or WhatsApp receipt)
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+251901302252"
                pattern="\+251[0-9]{9}"
                maxLength="13"
                title="Use +251 followed by nine digits."
                value={donor.phone}
                onChange={updateDonor}
                required={paymentMode === 'direct' || receiptChannels.includes('whatsapp')}
              />
            </label>
          </div>

          <fieldset className="donation-receipt-options">
            <legend>Send my receipt by</legend>
            <label>
              <input type="checkbox" checked={receiptChannels.includes('whatsapp')} onChange={() => toggleReceiptChannel('whatsapp')} />
              WhatsApp
            </label>
            <p>You can view and print your receipt on the confirmation page. WhatsApp delivery is optional.</p>
          </fieldset>

          {checkoutError && <p className="form-message error" role="alert">{checkoutError}</p>}
          {recoveryReceiptToken && (
            <p className="form-message" role="status">
              <a href={`/receipt/${recoveryReceiptToken}`}>Check the status of the existing payment request before retrying.</a>
            </p>
          )}
          <button className="primary-btn donation-submit" type="submit" disabled={checkoutLoading}>
            {checkoutLoading
              ? 'Sending payment request...'
              : paymentMode === 'direct'
                ? 'Request payment on phone'
                : 'Continue to secure payment'}
          </button>
          <p className="donation-security-note">Your payment is confirmed only after the payment provider verifies it.</p>
        </form>

        <aside className="donation-challenge-panel">
          <div className="panel-box">
            <span className="kicker">Community fundraisers</span>
            <h2>Help someone reach their goal</h2>
            {challenges.length === 0 && !loadingChallenges && !challengeError && (
              <p>No community fundraisers are published yet. You can submit one for review below.</p>
            )}
            {challenges.map((challenge) => {
              const goal = Number(challenge.goalAmount);
              const raised = Number(challenge.raisedAmount);
              const progress = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
              return (
                <article className="fundraiser-card" key={challenge.id}>
                  <h3>{challenge.title}</h3>
                  <p className="fundraiser-beneficiary">For {challenge.beneficiaryName}</p>
                  <p>{challenge.story}</p>
                  <div className="fundraiser-progress" aria-label={`${progress}% of goal raised`}>
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <p className="fundraiser-amounts">
                    {raised.toLocaleString()} ETB raised of {goal.toLocaleString()} ETB ({progress}%)
                  </p>
                  <button type="button" className="secondary-btn" onClick={() => setSupportTarget(`fundraiser:${challenge.slug}`)}>
                    Support this fundraiser
                  </button>
                </article>
              );
            })}
          </div>

          <form className="panel-box challenge-submit-form" onSubmit={submitChallenge}>
            <span className="kicker">Start a fundraiser</span>
            <h2>Share a challenge for review</h2>
            <p>Tell us who needs support and how donations will help. An organization admin reviews each request before it is published.</p>
            <label className="donation-field">
              Challenge title
              <input
                value={challengeForm.title}
                maxLength="160"
                onChange={(event) => setChallengeForm({ ...challengeForm, title: event.target.value })}
                required
              />
            </label>
            <label className="donation-field">
              Person or community supported
              <input
                value={challengeForm.beneficiaryName}
                maxLength="120"
                onChange={(event) => setChallengeForm({ ...challengeForm, beneficiaryName: event.target.value })}
                required
              />
            </label>
            <label className="donation-field">
              Story and intended use of funds
              <textarea
                value={challengeForm.story}
                minLength="20"
                maxLength="10000"
                rows="5"
                onChange={(event) => setChallengeForm({ ...challengeForm, story: event.target.value })}
                required
              />
            </label>
            <label className="donation-field">
              Fundraising goal (ETB)
              <input
                type="number"
                min="1"
                max="10000000"
                step="0.01"
                value={challengeForm.goalAmount}
                onChange={(event) => setChallengeForm({ ...challengeForm, goalAmount: event.target.value })}
                required
              />
            </label>
            <label className="donation-field">
              Contact email
              <input
                type="email"
                value={challengeForm.contactEmail}
                onChange={(event) => setChallengeForm({ ...challengeForm, contactEmail: event.target.value })}
                required
              />
            </label>
            <label className="donation-field">
              Contact phone (optional, international format)
              <input
                type="tel"
                placeholder="+251..."
                value={challengeForm.contactPhone}
                onChange={(event) => setChallengeForm({ ...challengeForm, contactPhone: event.target.value })}
              />
            </label>
            {challengeMessage && <p className="form-message" role="status">{challengeMessage}</p>}
            <button type="submit" className="primary-btn" disabled={challengeSubmitting}>
              {challengeSubmitting ? 'Submitting...' : 'Submit fundraiser for review'}
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
