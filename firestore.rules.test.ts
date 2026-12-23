import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Contract & Dirty Dozen static verification suite for firestore.rules.
 * Ensures all 8 Pillars, blueprint field bounds, and adversarial defenses
 * are present in the compiled ruleset before deployment.
 */
const rulesPath = fs.existsSync(path.resolve('firestore.rules'))
  ? path.resolve('firestore.rules')
  : path.resolve('DRAFT_firestore.rules');

const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));

test('Rules use rules_version 2 and start with default-deny safety net', () => {
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Dirty Dozen #1: Super Admin check mandates email_verified == true', () => {
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /authEmail\(\)\s*==\s*'agunggem64@gmail\.com'/);
});

test('Dirty Dozen #2 & #3: Admin profile claim verifies invite existence, email, and locked OPD', () => {
  assert.ok(
    rules.includes('exists(/databases/$(database)/documents/adminInvites/$(incoming().inviteId))'),
    'must verify invite existence'
  );
  assert.ok(
    rules.includes('get(/databases/$(database)/documents/adminInvites/$(incoming().inviteId)).data.email.lower() == authEmail()'),
    'must verify invite email matches verified auth email'
  );
  assert.ok(
    rules.includes('get(/databases/$(database)/documents/adminInvites/$(incoming().inviteId)).data.opd == incoming().opd'),
    'must enforce locked OPD from invite'
  );
  assert.match(rules, /data\.role\s*==\s*'admin_dinas'/);
});

test('Dirty Dozen #4 & #5: Strict hasAll/hasOnly schema guards and ownerId integrity', () => {
  assert.match(rules, /isValidInvitation\(incoming\(\)\)/);
  assert.match(rules, /isValidParticipant\(incoming\(\),\s*invitationId\)/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(\[/);
  assert.match(rules, /incoming\(\)\.ownerId\s*==\s*request\.auth\.uid/);
});

test('Dirty Dozen #6 & #7: Immutable ownerId/createdAt and server request.time enforcement', () => {
  assert.match(rules, /incoming\(\)\.ownerId\s*==\s*existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
});

test('Dirty Dozen #8 & #9: Path variable hardening & blueprint maxLength sync', () => {
  assert.match(rules, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rules, /id\.size\(\)\s*<=\s*128/);
  const waMax = blueprint.entities.Invitation.properties.waTemplate.maxLength;
  const sigMax = blueprint.entities.Participant.properties.signaturePath.maxLength;
  assert.ok(rules.includes(`data.waTemplate.size() <= ${waMax}`), 'waTemplate maxLength synced');
  assert.ok(rules.includes(`data.signaturePath.size() <= ${sigMax}`), 'signaturePath maxLength synced');
});

test('Dirty Dozen #10: Terminal archived state locked against non-Super Admin updates', () => {
  assert.match(rules, /existing\(\)\.status\s*!=\s*'archived'/);
  assert.match(rules, /parentInv\(\)\.status\s*!=\s*'archived'/);
});

test('Dirty Dozen #11 & #12: Master Gate parent exists() check and no blanket allow list/read', () => {
  assert.match(rules, /exists\(parentInvPath\(\)\)/);
  assert.doesNotMatch(rules, /allow\s+(read|list|get)\s*:\s*if\s+isSignedIn\(\)\s*;/);
});
