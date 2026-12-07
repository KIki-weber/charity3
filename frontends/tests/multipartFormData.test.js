import test from 'node:test';
import assert from 'node:assert/strict';
import { File } from 'node:buffer';

import { hasFileSelection, toMultipartFormData } from '../src/utils/multipartFormData.js';

test('single file fields are appended as uploaded files, not JSON strings', () => {
  const photo = new File(['portrait'], 'portrait.png', { type: 'image/png' });
  const values = { name: 'Amina', photo };

  assert.equal(hasFileSelection(values), true);

  const formData = toMultipartFormData(values);
  const uploadedPhoto = formData.get('photo');

  assert.equal(uploadedPhoto.name, 'portrait.png');
  assert.equal(uploadedPhoto.type, 'image/png');
  assert.equal(formData.get('name'), 'Amina');
});

test('multiple files and existing URLs remain separate multipart values', () => {
  const existingPhoto = '/uploads/team-members/existing.png';
  const newPhoto = new File(['new portrait'], 'new-portrait.png', { type: 'image/png' });
  const formData = toMultipartFormData({ photos: [existingPhoto, newPhoto] });
  const photos = formData.getAll('photos');

  assert.equal(photos.length, 2);
  assert.equal(photos[0], existingPhoto);
  assert.equal(photos[1].name, 'new-portrait.png');
});
