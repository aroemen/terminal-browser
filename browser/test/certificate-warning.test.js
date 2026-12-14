const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { test } = require("node:test");
const { showCertificateWarning } = require("../dist/session/certificate-warning");

test("a site with a hostname can be opened only with a matching certificate override", () => {
  const contents = Object.assign(new EventEmitter(), { getURL: () => "about:blank" });
  const url = "https://internal.example:8443/";
  const error = "net::ERR_CERT_AUTHORITY_INVALID";
  const fingerprint = "certificate-fingerprint";
  const override = { url, error, fingerprint };

  function check(failure, approval = null) {
    let prevented = false;
    let trusted = false;
    let warning;
    showCertificateWarning(contents, {
      ...override,
      event: { preventDefault: () => { prevented = true; } },
      callback: (accepted) => { trusted = accepted; },
      isMainFrame: true,
      ...failure,
    }, approval, (next) => { warning = next; });
    assert.equal(prevented, trusted);
    const result = { trusted, warning };
    contents.emit("did-start-navigation", { isMainFrame: true, isSameDocument: false });
    return result;
  }

  const blocked = check({});
  assert.equal(blocked.trusted, false);
  assert.deepEqual(blocked.warning.override, override);
  assert.equal(check({}, override).trusted, true);
  assert.equal(check({ fingerprint: "different" }, override).trusted, false);
  assert.equal(check({ isMainFrame: false }, override).warning, undefined);
  const revoked = { ...override, error: "net::ERR_CERT_REVOKED" };
  const refused = check(revoked, revoked);
  assert.equal(refused.trusted, false);
  assert.equal(refused.warning.override, null);
});
