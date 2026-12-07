import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { getAdminMediaPreview, normalizeMediaValues } from '../../utils/adminMedia';

export default function ProgramsAdminPage({ items = [], formData, setFormData, onSave, onEdit, onDelete, token, saving }) {
  const isEditing = Boolean(formData?.id);
  const galleryItems = normalizeMediaValues(formData?.photos);

  const handlePhotoSelection = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (selectedFiles.length === 0) {
      return;
    }

    const nextItems = [...galleryItems, ...selectedFiles].slice(0, 7);
    setFormData({ ...formData, photos: nextItems });
    event.target.value = '';
  };

  const removePhoto = (index) => {
    setFormData({
      ...formData,
      photos: galleryItems.filter((_, itemIndex) => itemIndex !== index),
    });
  };

  const renderExistingMedia = (label, value, onRemove) => {
    if (!value) {
      return null;
    }

    const media = getAdminMediaPreview(value);
    if (!media) return null;

    return (
      <div className="admin-media-preview">
        <span className="admin-media-preview-label">{label}</span>
        {media.kind === 'video' ? <video src={media.url} controls className="admin-existing-media" /> : media.kind === 'image' ? <img src={media.url} alt={label} className="admin-existing-media" /> : <a href={media.url} target="_blank" rel="noopener noreferrer" className="inline-link">Open file</a>}
        <button type="button" onClick={onRemove}>Remove current</button>
      </div>
    );
  };

  return (
    <div className="admin-panel panel-box">
      <h3><span className="admin-panel-heading-icon"><Plus size={18} aria-hidden="true" /></span>Programs <span className="admin-post-count">{items.length} posts</span></h3>

      <div className="admin-list-block">
        <div className="admin-list-heading"><span>Latest posts</span><span>{items.length} total</span></div>
        {items.length === 0 ? (
          <div className="empty-state">No programs added yet.</div>
        ) : (
          [...items].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0)).map((program) => {
            const preview = getAdminMediaPreview(normalizeMediaValues(program.photos)[0] || program.video || program.file);
            return (
              <div key={program.id} className="admin-item-row">
                <div className="admin-item-main">
                  {preview?.kind === 'image' ? (
                    <img src={preview.url} alt={program.programName || 'Program preview'} className="admin-item-thumb" />
                  ) : (
                    <div className="admin-item-thumb empty-thumb">IMG</div>
                  )}
                  <div>
                    <strong>{program.programName || 'Program'}</strong>
                    <small>{program.communityLocation || 'Location not set'}</small>
                  </div>
                </div>
                <div className="admin-item-actions">
                  <button type="button" className="admin-action-button edit-action" aria-label={`Edit ${program.programName || 'program'}`} title="Edit post" onClick={() => onEdit?.(program)}><Pencil size={15} aria-hidden="true" /><span>Edit</span></button>
                  <button type="button" className="admin-action-button delete-action" aria-label={`Delete ${program.programName || 'program'}`} title="Delete post" onClick={() => onDelete?.(program.id, token)}><Trash2 size={15} aria-hidden="true" /><span>Delete</span></button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="admin-form-heading"><div><span className="admin-form-eyebrow">{isEditing ? 'Update existing content' : 'Create content'}</span><h4>{isEditing ? 'Edit program' : 'Add a program'}</h4></div></div>
      <div className="admin-form-grid">
        <input value={formData.programName || ''} onChange={(e) => setFormData({ ...formData, programName: e.target.value })} placeholder="Program name" />
        <input value={formData.communityLocation || ''} onChange={(e) => setFormData({ ...formData, communityLocation: e.target.value })} placeholder="Location" />
        <input type="date" value={formData.startDate || ''} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
        <select value={formData.status || 'active'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <textarea value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Description" rows="4" />
      <div className="admin-form-grid">
        <div>
          <label>Photos (up to 7)</label>
          <input type="file" accept="image/*,.jpg,.jpeg,.png,.gif,.webp,.bmp,.jfif" multiple onChange={handlePhotoSelection} />
        </div>
        <div>
          <label>Video</label>
          <input type="file" accept="video/*,.mp4,.mov,.avi,.mkv,.webm" onChange={(e) => setFormData({ ...formData, video: e.target.files?.[0] || formData.video })} />
        </div>
        <div>
          <label>Document / file</label>
          <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf" onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || formData.file })} />
        </div>
      </div>

      {(formData.video || formData.file) && (
        <div className="admin-media-preview-stack">
          {renderExistingMedia('Current video', formData.video, () => setFormData({ ...formData, video: '' }))}
          {renderExistingMedia('Current file', formData.file, () => setFormData({ ...formData, file: '' }))}
        </div>
      )}

      {galleryItems.length > 0 && (
        <div className="admin-gallery-preview">
          {galleryItems.map((photo, index) => {
            const preview = getAdminMediaPreview(photo);
            return (
              <div key={`${index}-${typeof photo === 'string' ? photo : photo.name}`} className="admin-gallery-item">
                {preview?.kind === 'image' && <img src={preview.url} alt={`Photo preview ${index + 1}`} />}
                <button type="button" onClick={() => removePhoto(index)}>Cancel</button>
              </div>
            );
          })}
        </div>
      )}

      <button type="button" className="primary-btn admin-save-button" onClick={onSave} disabled={saving}>
        <Save size={17} aria-hidden="true" />{saving ? 'Saving...' : isEditing ? 'Update program' : 'Save program'}
      </button>
    </div>
  );
}
