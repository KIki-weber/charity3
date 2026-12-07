import { Pencil, Save, Trash2, UsersRound } from 'lucide-react';
import { getAdminMediaPreview } from '../../utils/adminMedia';

export default function TeamAdminPage({ items = [], formData, setFormData, onSave, onEdit, onDelete, token, saving }) {
  const isEditing = Boolean(formData?.id);
  const preview = getAdminMediaPreview(formData?.photo);

  return (
    <div className="admin-panel panel-box">
      <h3><span className="admin-panel-heading-icon"><UsersRound size={18} aria-hidden="true" /></span>Team members <span className="admin-post-count">{items.length} posts</span></h3>

      <div className="admin-list-block">
        <div className="admin-list-heading"><span>Latest posts</span><span>{items.length} total</span></div>
        {items.length === 0 ? (
          <div className="empty-state">No team members added yet.</div>
        ) : (
          [...items].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0)).map((member) => {
            const media = getAdminMediaPreview(member.photo);
            return (
              <div key={member.id} className="admin-item-row">
                <div className="admin-item-main">
                  {media?.kind === 'image' ? (
                    <img src={media.url} alt={`${member.name || 'Team member'} preview`} className="admin-item-thumb" />
                  ) : (
                    <div className="admin-item-thumb empty-thumb">{member.name?.charAt(0)?.toUpperCase() || 'T'}</div>
                  )}
                  <div>
                    <strong>{member.name || 'Team member'}</strong>
                    <small>{member.field || 'Field not set'}</small>
                    {member.phone && <small>{member.phone}</small>}
                  </div>
                </div>
                <div className="admin-item-actions">
                  <button type="button" className="admin-action-button edit-action" aria-label={`Edit ${member.name || 'team member'}`} title="Edit post" onClick={() => onEdit?.(member)}><Pencil size={15} aria-hidden="true" /><span>Edit</span></button>
                  <button type="button" className="admin-action-button delete-action" aria-label={`Delete ${member.name || 'team member'}`} title="Delete post" onClick={() => onDelete?.(member.id, token)}><Trash2 size={15} aria-hidden="true" /><span>Delete</span></button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="admin-form-heading"><div><span className="admin-form-eyebrow">{isEditing ? 'Update existing content' : 'Create content'}</span><h4>{isEditing ? 'Edit team member' : 'Add a team member'}</h4></div></div>
      <div className="admin-form-grid">
        <input value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Name" />
        <input value={formData.country || ''} onChange={(e) => setFormData({ ...formData, country: e.target.value })} placeholder="Country" />
        <input value={formData.city || ''} onChange={(e) => setFormData({ ...formData, city: e.target.value })} placeholder="City" />
        <label className="team-phone-field">
          <span>Phone (include country calling code)</span>
          <input
            type="tel"
            autoComplete="tel"
            value={formData.phone || ''}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 555 123 4567"
            title="Enter the phone number with its country calling code, such as +1 555 123 4567."
          />
        </label>
        <input value={formData.field || ''} onChange={(e) => setFormData({ ...formData, field: e.target.value })} placeholder="Field" />
        <input type="number" value={formData.years || 0} onChange={(e) => setFormData({ ...formData, years: Number(e.target.value) })} placeholder="Years" />
      </div>

      <div className="admin-form-grid">
        <div>
          <label htmlFor="team-member-photo">Photo</label>
          <input
            id="team-member-photo"
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.gif,.webp,.bmp,.jfif"
            onChange={(event) => setFormData({ ...formData, photo: event.target.files?.[0] || formData.photo })}
          />
        </div>
      </div>

      {preview && (
        <div className="admin-media-preview-stack">
          <div className="admin-media-preview">
            <span className="admin-media-preview-label">Photo preview</span>
            <img src={preview.url} alt={`${formData.name || 'Team member'} photo`} className="admin-existing-media" />
            <button type="button" onClick={() => setFormData({ ...formData, photo: '' })}>Remove current</button>
          </div>
        </div>
      )}

      <button type="button" className="primary-btn admin-save-button" onClick={onSave} disabled={saving}>
        <Save size={17} aria-hidden="true" />{saving ? 'Saving...' : isEditing ? 'Update team member' : 'Save team member'}
      </button>
    </div>
  );
}
