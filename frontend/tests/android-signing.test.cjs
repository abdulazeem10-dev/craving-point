const test = require('node:test');
const assert = require('node:assert/strict');
const { appendReleaseSigning } = require('../plugins/withReleaseSigning');

test('release signing is added once to generated Groovy configuration', () => {
  const original = 'android { buildTypes { release {} } }';
  const configured = appendReleaseSigning(original);
  assert.ok(configured.startsWith(original));
  assert.equal(appendReleaseSigning(configured), configured);
  assert.match(configured, /CRAVING_POINT_RELEASE_SIGNING_REQUIRED/);
  assert.match(configured, /signingConfig signingConfigs\.githubRelease/);
  assert.match(configured, /throw new GradleException/);
  assert.match(configured, /versionCode Integer\.parseInt\(version\)/);
});
