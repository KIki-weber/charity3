import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import api from '../../services/api';

export default function DonationReceiptPage() {
  const { receiptToken } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [statusCheckMessage, setStatusCheckMessage] = useState('');
  const [deliveryMessage, setDeliveryMessage] = useState('');
  const [sendingReceipt, setSendingReceipt] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadReceipt = useCallback(async () => {
    try {
      const { data } = await api.get(`/payments/receipts/${encodeURIComponent(receiptToken)}`);
      setReceipt(data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load this receipt.');
    } finally {
      setLoading(false);
    }
  }, [receiptToken]);

  useEffect(() => {
    let active = true;
    api.get(`/payments/receipts/${encodeURIComponent(receiptToken)}`)
      .then(({ data }) => {
        if (active) setReceipt(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Unable to load this receipt.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [receiptToken]);

  const receiptStatus = receipt?.status;
  useEffect(() => {
    if (!['pending', 'checkout_failed'].includes(receiptStatus)) return undefined;
    let attempts = 0;
    const intervalId = window.setInterval(() => {
      attempts += 1;
      loadReceipt();
      if (attempts >= 36) window.clearInterval(intervalId);
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [loadReceipt, receiptStatus]);

  const checkProviderStatus = async () => {
    setCheckingStatus(true);
    setStatusCheckMessage('');
    try {
      await api.post(`/payments/receipts/${encodeURIComponent(receiptToken)}/check-status`);
      await loadReceipt();
    } catch (requestError) {
      setStatusCheckMessage(requestError.response?.data?.message || 'Unable to verify payment status right now.');
    } finally {
      setCheckingStatus(false);
    }
  };

  const resendReceipt = async () => {
    setSendingReceipt(true);
    setDeliveryMessage('');
    try {
      const { data } = await api.post(`/payments/receipts/${encodeURIComponent(receiptToken)}/resend`);
      setDeliveryMessage(data.message);
    } catch (requestError) {
      setDeliveryMessage(requestError.response?.data?.message || 'Unable to send the receipt right now.');
    } finally {
      setSendingReceipt(false);
    }
  };

  if (loading) {
    return <section className="section-block"><div className="panel-box">Loading receipt...</div></section>;
  }
  if (error) {
    return <section className="section-block"><div className="panel-box form-message error" role="alert">{error}</div></section>;
  }

  const isPaid = receipt.status === 'paid';
  return (
    <section className="section-block receipt-page">
      <article className="panel-box branded-receipt">
        {receipt.organizationLogoUrl && (
          <img className="receipt-logo" src={receipt.organizationLogoUrl} alt={`${receipt.organizationName} logo`} />
        )}
        <span className="kicker">{receipt.organizationName}</span>
        <h1>{isPaid ? 'Donation receipt' : 'Payment status'}</h1>
        <p className={isPaid ? 'receipt-status paid' : 'receipt-status pending'}>
          {isPaid
            ? 'Payment confirmed. Thank you for supporting our work.'
            : receipt.status === 'failed' || receipt.status === 'cancelled'
              ? `Payment ${receipt.status}. No donation was recorded as paid.`
                : receipt.paymentMode === 'direct'
                  ? 'Approve the payment request on your phone. This page will update after SantimPay confirms the transaction.'
                  : 'Your donation is awaiting payment confirmation. This page will update when the provider confirms it.'}
        </p>
        <dl className="receipt-details">
          <div><dt>Donor</dt><dd>{receipt.donorName}</dd></div>
          <div><dt>Amount</dt><dd>{Number(receipt.amount).toLocaleString()} {receipt.currency}</dd></div>
          {receipt.designationName && <div><dt>Supporting</dt><dd>{receipt.designationName}</dd></div>}
          {receipt.paymentMethod && <div><dt>Payment method</dt><dd>{receipt.paymentMethod}</dd></div>}
          <div><dt>Reference</dt><dd>{receipt.paymentReference}</dd></div>
          {receipt.paidAt && <div><dt>Paid on</dt><dd>{new Date(receipt.paidAt).toLocaleString()}</dd></div>}
        </dl>
        {statusCheckMessage && <p className="form-message error" role="alert">{statusCheckMessage}</p>}
        {deliveryMessage && <p className="form-message" role="status">{deliveryMessage}</p>}
        <div className="receipt-actions">
          {!isPaid && receipt.status !== 'failed' && receipt.status !== 'cancelled' && (
            <button type="button" className="secondary-btn" disabled={checkingStatus} onClick={checkProviderStatus}>
              {checkingStatus ? 'Checking with SantimPay...' : 'Check payment status'}
            </button>
          )}
          {isPaid && receipt.receiptDeliveryRequested && <button type="button" className="secondary-btn" disabled={sendingReceipt} onClick={resendReceipt}>
            {sendingReceipt ? 'Sending receipt...' : 'Send receipt again'}
          </button>}
          {isPaid && <button type="button" className="primary-btn" onClick={() => window.print()}>Print / save receipt</button>}
        </div>
      </article>
    </section>
  );
}
