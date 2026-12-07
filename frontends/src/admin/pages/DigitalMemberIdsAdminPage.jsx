import { useRef } from 'react';
import { BadgeCheck, IdCard, Pencil, Printer, Save, Trash2 } from 'lucide-react';

import DigitalMemberCard from '../../components/DigitalMemberCard';
import { normalizeMediaValues } from '../../utils/adminMedia';

export default function DigitalMemberIdsAdminPage({
  items = [],
  teamMembers = [],
  formData,
  setFormData,
  onSave,
  onEdit,
  onDelete,
  token,
  saving,
}) {
  const formHeadingRef = useRef(null);
  const isEditing = Boolean(formData?.id);
  const selectedMember = teamMembers.find(
    (member) => String(member.id) === String(formData?.memberId)
  ) || formData?.member || null;
  const availableMembers = teamMembers.filter((member) => (
    isEditing
      ? String(member.id) === String(formData.memberId)
      : !items.some((item) => String(item.memberId) === String(member.id))
  ));
  const previewRecord = { ...formData, member: selectedMember };

  const handleEdit = (digitalId) => {
    onEdit?.(digitalId);
    window.requestAnimationFrame(() => {
      formHeadingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      formHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const handleMemberChange = (event) => {
    const member = teamMembers.find((entry) => String(entry.id) === event.target.value);
    setFormData({
      ...formData,
      memberId: event.target.value,
      fullName: member?.name || '',
      country: member?.country || '',
      phone: member?.phone || '',
      photo: normalizeMediaValues(member?.photo)[0] || '',
      member,
    });
  };

  const handlePrint = (id) => {
    const wrapper = document.getElementById(`digital-member-card-${id}`);
    const card = wrapper?.querySelector('.digital-member-card');
    if (!card) return;

    card.classList.add('print-target');
    window.addEventListener('afterprint', () => card.classList.remove('print-target'), { once: true });
    window.print();
  };

  return (
    <div className="admin-panel panel-box digital-id-admin-panel">
      <h3>
        <span className="admin-panel-heading-icon"><IdCard size={18} aria-hidden="true" /></span>
        Digital member IDs
        <span className="admin-post-count">{items.length} cards</span>
      </h3>

      <div className="admin-list-block">
        <div className="admin-list-heading"><span>Member cards</span><span>{items.length} total</span></div>
        {items.length === 0 ? (
          <div className="empty-state">No digital IDs yet. Select a team member below to create their card.</div>
        ) : (
          [...items].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0)).map((digitalId) => (
            <section className="digital-id-record" key={digitalId.id}>
              <div className="digital-id-record-heading">
                <div>
                  <strong>{digitalId.member?.name || digitalId.fullName || 'Member'}</strong>
                  <span>{digitalId.digitalIdNumber}</span>
                </div>
                <span className={`digital-member-status status-${digitalId.status === 'inactive' ? 'inactive' : 'active'}`}>
                  {digitalId.status === 'inactive' ? 'Inactive' : 'Active'}
                </span>
              </div>
              <div className="digital-id-print-wrap" id={`digital-member-card-${digitalId.id}`}>
                <DigitalMemberCard record={digitalId} />
              </div>
              <div className="admin-item-actions digital-id-card-actions">
                <button
                  type="button"
                  className="admin-action-button print-action"
                  aria-label={`Print card for ${digitalId.member?.name || digitalId.fullName || 'member'}`}
                  onClick={() => handlePrint(digitalId.id)}
                >
                  <Printer size={15} aria-hidden="true" /><span>Print card</span>
                </button>
                <button
                  type="button"
                  className="admin-action-button edit-action"
                  aria-label={`Edit ${digitalId.member?.name || digitalId.fullName || 'digital ID'}`}
                  onClick={() => handleEdit(digitalId)}
                >
                  <Pencil size={15} aria-hidden="true" /><span>Edit / status</span>
                </button>
                <button
                  type="button"
                  className="admin-action-button delete-action"
                  aria-label={`Delete ${digitalId.member?.name || digitalId.fullName || 'digital ID'}`}
                  onClick={() => onDelete?.(digitalId.id, token)}
                >
                  <Trash2 size={15} aria-hidden="true" /><span>Delete</span>
                </button>
              </div>
            </section>
          ))
        )}
      </div>

      <div className="admin-form-heading" ref={formHeadingRef} tabIndex={-1}>
        <div>
          <span className="admin-form-eyebrow">{isEditing ? 'Update existing membership' : 'Create a member card'}</span>
          <h4>{isEditing ? 'Edit digital ID and status' : 'Create digital member ID'}</h4>
        </div>
      </div>

      <div className="admin-form-grid digital-id-form-grid">
        <label>
          Team member
          <select
            value={formData.memberId || ''}
            onChange={handleMemberChange}
            disabled={isEditing}
            required
          >
            <option value="">Select a team member</option>
            {availableMembers.map((member) => (
              <option key={member.id} value={member.id}>{member.name} · {member.field}</option>
            ))}
          </select>
        </label>
        <label>
          Card status
          <select
            value={formData.status || 'active'}
            onChange={(event) => setFormData({ ...formData, status: event.target.value })}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <label>
          Job title (optional)
          <input value={formData.title || ''} onChange={(event) => setFormData({ ...formData, title: event.target.value })} placeholder="Title shown on card" />
        </label>
        <label>
          Department (optional)
          <input value={formData.department || ''} onChange={(event) => setFormData({ ...formData, department: event.target.value })} placeholder="Department" />
        </label>
        <label>
          Membership type
          <input value={formData.membershipType || ''} onChange={(event) => setFormData({ ...formData, membershipType: event.target.value })} placeholder="Member" />
        </label>
        <label>
          Organization name
          <input value={formData.organizationName || ''} onChange={(event) => setFormData({ ...formData, organizationName: event.target.value })} placeholder="Peace & Love Development Organization" />
        </label>
        <label>
          Issue date
          <input type="date" value={formData.issueDate || ''} onChange={(event) => setFormData({ ...formData, issueDate: event.target.value })} />
        </label>
        <label>
          Expiry date (optional)
          <input type="date" value={formData.expiryDate || ''} onChange={(event) => setFormData({ ...formData, expiryDate: event.target.value })} />
        </label>
      </div>

      {selectedMember ? (
        <div className="digital-id-member-source">
          <div className="digital-id-member-source-heading"><BadgeCheck size={17} aria-hidden="true" />Member details are filled from the team record</div>
          <div className="digital-id-member-source-details">
            <span><strong>Name</strong>{selectedMember.name}</span>
            <span><strong>Field</strong>{selectedMember.field || '—'}</span>
            <span><strong>Location</strong>{[selectedMember.city, selectedMember.country].filter(Boolean).join(', ') || '—'}</span>
            <span><strong>Phone</strong>{selectedMember.phone || '—'}</span>
          </div>
          <DigitalMemberCard record={previewRecord} />
        </div>
      ) : (
        <div className="digital-id-member-source empty-state">Choose a team member to preview their card details.</div>
      )}

      <button type="button" className="primary-btn admin-save-button" onClick={onSave} disabled={saving || !formData.memberId}>
        <Save size={17} aria-hidden="true" />
        {saving ? 'Saving...' : isEditing ? 'Update digital ID' : 'Create digital ID'}
      </button>
    </div>
  );
}
