'use strict';
// Anonymous play counts, sent to TelemetryDeck. No name, no save data, no cookies: a random id kept in this browser,
// the version, and which milestone was reached. Signals from a local copy are marked as tests.
const Stats = (() => {
  const APP = '679430DB-A6EB-4E9E-B978-BCA3C8B1E748', URL = 'https://nom.telemetrydeck.com/v2/', local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$|\.test$/.test(location.hostname) || location.protocol === 'file:';
  const id = () => { try { let v = localStorage.getItem('york-player'); if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); localStorage.setItem('york-player', v); } return v; } catch (e) { return 'no-storage'; } };
  const session = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  const send = (type, extra = {}) => { try { return fetch(URL, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify([{ appID: APP, clientUser: id(), sessionID: session, type, isTestMode: local, payload: { version: (typeof Build !== 'undefined' && Build.VERSION) || '', pad: String(!!(typeof Input !== 'undefined' && Input.pad)), ...extra } }]) }).catch(() => null); } catch (e) { return null; } };
  return { send, local };
})();
