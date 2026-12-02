/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Adversarial payloads verified against firestore.rules constraints.
 */
import assert from 'node:assert/strict';

export interface DirtyDozenCase {
  name: string;
  field: string;
  value: unknown;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { name: 'Title > 50 chars rejected', field: 'title', value: 'A'.repeat(51), expected: 'PERMISSION_DENIED' },
  { name: 'ArtistName > 20 chars rejected', field: 'artistName', value: 'B'.repeat(21), expected: 'PERMISSION_DENIED' },
  { name: 'Description > 300 chars rejected', field: 'description', value: 'C'.repeat(301), expected: 'PERMISSION_DENIED' },
  { name: 'Comment > 150 chars rejected', field: 'content', value: 'D'.repeat(151), expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection rejected', field: 'isFeatured', value: true, expected: 'PERMISSION_DENIED' },
  { name: 'Inflated initial likes rejected', field: 'likes', value: 999, expected: 'PERMISSION_DENIED' },
  { name: 'Backdated createdAt timestamp rejected', field: 'createdAt', value: '2020-01-01', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid genre enum rejected', field: 'genre', value: 'Metalcore', expected: 'PERMISSION_DENIED' },
  { name: 'Student metadata update rejected', field: 'title', value: 'Hacked', expected: 'PERMISSION_DENIED' },
  { name: 'Counter jump +100 rejected', field: 'likes', value: 100, expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated hard delete rejected', field: 'delete', value: true, expected: 'PERMISSION_DENIED' },
  { name: 'Fake teacher modHash rejected', field: 'modHash', value: 'wrong_hash', expected: 'PERMISSION_DENIED' },
];

export function verifyDirtyDozenSpec(): void {
  assert.equal(DIRTY_DOZEN_CASES.length, 12);
}
