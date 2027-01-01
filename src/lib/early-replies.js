// The page's head already asks for what the game needs first, while the rest of the page is still on its way.
// A preload link would be the usual way, but WebKit, which Safari is made with, then asks for everything twice.

const replies = globalThis.earlyReplies ?? {};

/** The reply from this address. The first time, it's the one that's on its way already. `options` are for fetch. */
export function getReply(address, options) {
  const reply = replies[address] ?? fetch(address, options);
  delete replies[address];
  return reply;
}
