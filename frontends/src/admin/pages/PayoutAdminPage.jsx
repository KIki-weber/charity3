import { useCallback, useEffect, useMemo, useState } from 'react';

import api from '../../services/api';

const emptyForm = {
  amount: '',
  reason: '',
  recipientAccountNumber: '',
  paymentMethod: '',
};

export default function PayoutAdminPage({ token }) {
  const [methods, setMethods] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const loadData = useCallback(async () => {
    try {
      const [methodResponse, payoutResponse] = await Promise.all([
        api.get('/admin/payments/payouts/methods', { headers }),
        api.get('/admin/payments/payouts', { headers }),
      ]);
      setMethods(methodResponse.data.methods);
      setPayouts(payoutResponse.data);
      setForm((current) => ({
        ...current,
        paymentMethod: current.paymentMethod || methodResponse.data.methods[0] || '',
      }));
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load payout tools.');
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/admin/payments/payouts/methods', { headers }),
      api.get('/admin/payments/payouts', { headers }),
    ])
      .then(([methodResponse, payoutResponse]) => {
        if (!active) return;
        setMethods(methodResponse.data.methods);
        setPayouts(payoutResponse.data);
        setForm((current) => ({
          ...current,
          paymentMethod: current.paymentMethod || methodResponse.data.methods[0] || '',
        }));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load payout tools.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, headers]);

  const submitPayout = async (event) => {
    event.preventDefault();
    if (!window.confirm('Send this money from the organization account? This is a payout, not a reversal of a donor payment.')) {
      return;
    }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/admin/payments/payouts', {
        ...form,
        confirmPayout: true,
      }, { headers });
      setMessage(data.message);
      setForm({ ...emptyForm, paymentMethod: methods[0] || '' });
      await loadData();
    } catch (requestError) {
      const errorMessage = requestError.response?.data?.message || 'Unable to create the payout.';
      const paymentReference = requestError.response?.data?.paymentReference;
      if (paymentReference) {
        await loadData();
        setError(`${errorMessage} Reference: ${paymentReference}`);
      } else {
        setError(errorMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const checkStatus = async (payout) => {
    setCheckingId(payout.id);
    setError('');
    try {
      await api.post(`/admin/payments/payouts/${payout.id}/check-status`, {}, { headers });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to check payout status.');
    } finally {
      setCheckingId(null);
    }
  };

  if (loading) return <div className="panel-box">Loading payout tools...</div>;

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="kicker">Admin only · B2C</span>
          <h2>Payouts and refund transfers</h2>
          <p>Send funds to a wallet or bank account using the SantimPay SDK.</p>
        </div>
      </div>
      <p className="form-message error">
        A payout sends a new transfer; it does not reverse or cancel the original donor payment.
      </p>
      {error && <p className="form-message error" role="alert">{error}</p>}
      {message && <p className="form-message" role="status">{message}</p>}

      <form className="admin-form payout-form" onSubmit={submitPayout}>
        <label>
          Amount (ETB)
          <input
            type="number"
            min="1"
            max="10000000"
            step="0.01"
            value={form.amount}
            onChange={(event) => setForm({ ...form, amount: event.target.value })}
            required
          />
        </label>
        <label>
          Payment method
          <select
            value={form.paymentMethod}
            onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}
            required
            disabled={!methods.length}
          >
            {methods.map((method) => <option key={method} value={method}>{method}</option>)}
          </select>
        </label>
        <label>
          Recipient wallet phone or bank account
          <input
            value={form.recipientAccountNumber}
            onChange={(event) => setForm({ ...form, recipientAccountNumber: event.target.value })}
            placeholder="+251..."
            required
          />
        </label>
        <label>
          Reason for payout
          <input
            value={form.reason}
            maxLength="160"
            onChange={(event) => setForm({ ...form, reason: event.target.value })}
            required
          />
        </label>
        {!methods.length && <p className="form-message error">No payout partner methods are configured. Ask SantimPay for your enabled partners, then set SANTIMPAY_PAYOUT_METHODS on the backend.</p>}
        <button type="submit" className="primary-btn" disabled={submitting || !methods.length}>
          {submitting ? 'Sending payout request...' : 'Send payout request'}
        </button>
      </form>

      <h3 className="payout-history-title">Recent payout requests</h3>
      {payouts.length === 0 ? (
        <div className="empty-state">No payout requests have been made.</div>
      ) : (
        <div className="fundraising-review-list">
          {payouts.map((payout) => (
            <article className="panel-box fundraising-review-card" key={payout.id}>
              <div className="fundraising-review-heading">
                <div>
                  <h3>{Number(payout.amount).toLocaleString()} {payout.currency} · {payout.paymentMethod}</h3>
                  <p>{payout.reason} · To {payout.recipientAccount}</p>
                </div>
                <span className={`fundraising-status status-${payout.status}`}>{payout.status.replace('_', ' ')}</span>
              </div>
              <p className="fundraising-contact">Reference: {payout.paymentReference}{payout.providerTransactionId ? ` · Provider: ${payout.providerTransactionId}` : ''}</p>
              {!['completed', 'failed'].includes(payout.status) && (
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={checkingId === payout.id}
                  onClick={() => checkStatus(payout)}
                >
                  {checkingId === payout.id ? 'Checking...' : 'Check payout status'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
