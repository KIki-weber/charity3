import { useState } from 'react';
import { BadgeCheck, Printer, Search } from 'lucide-react';

import { lookupDigitalMemberId } from '../../services/backendApi';
import DigitalMemberCard from '../../components/DigitalMemberCard';

export default function DigitalIdLookup() {
  const [memberId, setMemberId] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePrint = () => {
    const card = document.querySelector('#public-digital-id-print-card .digital-member-card');
    if (!card) return;

    card.classList.add('print-target');
    window.addEventListener('afterprint', () => card.classList.remove('print-target'), { once: true });
    window.print();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedId = memberId.trim();
    if (!normalizedId) {
      setError('Enter the member ID printed on the card.');
      setResult(null);
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await lookupDigitalMemberId(normalizedId);
      setResult(response.data);
    } catch (lookupError) {
      if (lookupError.response?.status === 404) {
        setError('We could not find a membership card with that ID.');
      } else {
        console.error('Failed to verify digital member ID:', lookupError);
        setError('Membership verification is temporarily unavailable. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section-block digital-id-lookup" aria-labelledby="digital-id-lookup-title">
      <div className="digital-id-lookup-heading">
        <span className="digital-id-lookup-icon"><BadgeCheck size={22} aria-hidden="true" /></span>
        <div>
          <span className="kicker">Member services</span>
          <h2 id="digital-id-lookup-title">Verify a membership ID</h2>
          <p>Enter the ID printed on a member card to check its current status.</p>
        </div>
      </div>

      <form className="digital-id-lookup-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="digital-id-search">Membership ID</label>
        <input
          id="digital-id-search"
          value={memberId}
          onChange={(event) => setMemberId(event.target.value)}
          placeholder="For example, DIG-123"
          autoComplete="off"
        />
        <button type="submit" className="primary-btn" disabled={loading}>
          <Search size={17} aria-hidden="true" />
          {loading ? 'Checking...' : 'Check ID'}
        </button>
      </form>

      {error && <p className="digital-id-lookup-message error" role="alert">{error}</p>}
      {result && (
        <div className="digital-id-lookup-result" aria-live="polite">
          <p className={`digital-id-lookup-message status-${result.status}`}>
            {result.status === 'active'
              ? 'This membership is active.'
              : result.expired
                ? 'This membership has expired and is inactive.'
                : 'This membership is inactive.'}
          </p>
          <div className="digital-id-print-wrap" id="public-digital-id-print-card">
            <DigitalMemberCard record={result} />
          </div>
          <button type="button" className="admin-action-button print-action" onClick={handlePrint}>
            <Printer size={16} aria-hidden="true" />Print membership card
          </button>
        </div>
      )}
    </section>
  );
}
