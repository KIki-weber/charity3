import heroImage from '../assets/hero.png';
import { toApiUrl } from '../utils/apiUrl';
import { normalizeMediaValues } from '../utils/adminMedia';

const getMember = (record) => record?.member || record || {};

export default function DigitalMemberCard({ record }) {
  const member = getMember(record);
  const photoValue = member.photo || record?.photo;
  const photo = normalizeMediaValues(photoValue).find((value) => typeof value === 'string') || '';
  const photoUrl = toApiUrl(photo);
  const expired = Boolean(
    record?.expired
    || (record?.expiryDate && record.expiryDate < new Date().toISOString().slice(0, 10))
  );
  const status = record?.status === 'inactive' || expired ? 'inactive' : 'active';
  const organizationName = record?.organizationName || 'Peace & Love Development Organization';

  return (
    <article className={`digital-member-card status-${status}`}>
      <header className="digital-member-card-header">
        <img src={heroImage} alt="" className="digital-member-card-brand-image" />
        <div className="digital-member-card-brand">
          <strong>{organizationName}</strong>
          <span>OFFICIAL MEMBER IDENTIFICATION</span>
        </div>
        <span className={`digital-member-status status-${status}`}>{status}</span>
      </header>

      <div className="digital-member-card-content">
        <div className="digital-member-card-photo">
          {photoUrl
            ? <img src={photoUrl} alt={`${member.name || record?.fullName || 'Member'} portrait`} />
            : <span aria-hidden="true">{(member.name || record?.fullName || 'M').slice(0, 1).toUpperCase()}</span>}
        </div>

        <div className="digital-member-card-details">
          <h3>{member.name || record?.fullName || 'Member name'}</h3>
          <p className="digital-member-card-role">{record?.title || member.field || 'Organization member'}</p>
          <dl>
            <div><dt>Member ID</dt><dd>{record?.digitalIdNumber || 'Pending'}</dd></div>
            <div><dt>Department</dt><dd>{record?.department || member.field || '—'}</dd></div>
            <div><dt>Location</dt><dd>{[member.city, member.country || record?.country].filter(Boolean).join(', ') || '—'}</dd></div>
            <div><dt>Membership</dt><dd>{record?.membershipType || 'Member'}</dd></div>
            <div><dt>Issued</dt><dd>{record?.issueDate || '—'}</dd></div>
            <div><dt>Expires</dt><dd>{record?.expiryDate || 'No expiry'}</dd></div>
          </dl>
        </div>
      </div>

      <footer className="digital-member-card-footer">
        <span>Authorized organization identification</span>
        <strong>{status === 'active' ? 'ACTIVE MEMBER' : expired ? 'EXPIRED' : 'INACTIVE MEMBER'}</strong>
      </footer>
    </article>
  );
}
