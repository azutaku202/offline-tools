'use strict';
// Public transfers must never fall back to direct ICE. Separate from private LAN pairing.
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OfflinePublicPrivacy = api;
})(globalThis, () => {
  function relayConfig(ticket, now = Date.now()) {
    if (!ticket || !Number.isSafeInteger(ticket.expiresAt) ||
        ticket.expiresAt <= now || ticket.expiresAt > now + 600000 ||
        typeof ticket.username !== 'string' || !ticket.username ||
        typeof ticket.credential !== 'string' || !ticket.credential ||
        !Array.isArray(ticket.urls) || !ticket.urls.length ||
        ticket.urls.length > 4 ||
        ticket.urls.some(url => typeof url !== 'string' ||
          !/^turns:[a-z0-9.-]+(?::[0-9]{1,5})?\?transport=tcp$/i.test(url))) {
      throw Error('Secure relay unavailable');
    }
    return {iceTransportPolicy:'relay', iceCandidatePoolSize:0,
      bundlePolicy:'max-bundle', iceServers:[{urls:[...ticket.urls],
        username:ticket.username, credential:ticket.credential}]};
  }
  async function assertRelay(pc) {
    if (pc?.getConfiguration?.()?.iceTransportPolicy !== 'relay' ||
        typeof pc.getStats !== 'function') throw Error('Relay verification unavailable');
    const stats = await pc.getStats();
    const transports = [...stats.values()].filter(x => x.type === 'transport' && x.selectedCandidatePairId);
    if (!transports.length) throw Error('No verified relay');
    for (const transport of transports) {
      const pair = stats.get(transport.selectedCandidatePairId);
      if (pair?.state !== 'succeeded' ||
          stats.get(pair.localCandidateId)?.candidateType !== 'relay' ||
          stats.get(pair.remoteCandidateId)?.candidateType !== 'relay') {
        throw Error('Direct or unverified connection blocked');
      }
    }
  }
  return Object.freeze({relayConfig, assertRelay});
});
