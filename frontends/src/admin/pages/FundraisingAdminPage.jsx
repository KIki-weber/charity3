import { useCallback, useEffect, useState } from 'react';

import api from '../../services/api';

export default function FundraisingAdminPage({ token }) {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const loadChallenges = useCallback(async () => {
    try {
      const { data } = await api.get('/fundraising-challenges/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChallenges(data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load fundraiser submissions.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    api.get('/fundraising-challenges/admin', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(({ data }) => {
        if (active) setChallenges(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Unable to load fundraiser submissions.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const updateStatus = async (id, status) => {
    setSavingId(id);
    setError('');
    try {
      await api.patch(`/fundraising-challenges/${id}/status`, { status }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadChallenges();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update fundraiser status.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <div className="panel-box">Loading fundraiser submissions...</div>;

  return (
    <section className="admin-panel fundraising-admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="kicker">Community stories</span>
          <h2>Fundraising challenges</h2>
          <p>Review submitted stories before publishing them on the public donation page.</p>
        </div>
      </div>
      {error && <p className="form-message error" role="alert">{error}</p>}
      {challenges.length === 0 ? (
        <div className="empty-state">No fundraising challenges have been submitted.</div>
      ) : (
        <div className="fundraising-review-list">
          {challenges.map((challenge) => (
            <article className="panel-box fundraising-review-card" key={challenge.id}>
              <div className="fundraising-review-heading">
                <div>
                  <h3>{challenge.title}</h3>
                  <p>For {challenge.beneficiaryName} · Goal {Number(challenge.goalAmount).toLocaleString()} ETB</p>
                </div>
                <span className={`fundraising-status status-${challenge.status}`}>{challenge.status.replace('_', ' ')}</span>
              </div>
              <p>{challenge.story}</p>
              <p className="fundraising-contact">Contact: {challenge.contactEmail}{challenge.contactPhone ? ` · ${challenge.contactPhone}` : ''}</p>
              {challenge.status === 'pending_review' && (
                <div className="receipt-actions">
                  <button type="button" className="primary-btn" disabled={savingId === challenge.id} onClick={() => updateStatus(challenge.id, 'published')}>
                    Approve and publish
                  </button>
                  <button type="button" className="secondary-btn" disabled={savingId === challenge.id} onClick={() => updateStatus(challenge.id, 'rejected')}>
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
