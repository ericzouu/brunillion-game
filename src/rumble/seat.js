// Who we are to the server, and the table we sit at. Both are kept in this tab only: a refresh leads back to the
// same seat, and two tabs are two players.

const KEY = "rumble-key";
const TABLE = "rumble-code";

/** A secret that proves the seat is ours when we come back to it. */
export const seatKey = read(KEY) || makeKey();

/**
 * A duplicated tab has the same key, so both would sit on one seat. The newest one keeps it.
 * @param {Function} onTaken a newer tab has our seat
 */
export function shareSeat(onTaken) {
  if (!window.BroadcastChannel) return; // on older iPhones the server still tells them after a while
  const otherTabs = new BroadcastChannel("rumble");
  otherTabs.onmessage = ({ data }) => data === seatKey && onTaken();
  otherTabs.postMessage(seatKey);
}

/** Whether we had a seat at this table, and didn't leave it. */
export const isOurTable = (code) => code !== "" && code === read(TABLE);
export const rememberTable = (code) => write(TABLE, code);
export const forgetTable = () => write(TABLE, "");

function makeKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  write(KEY, key);
  return key;
}

function read(name) {
  try {
    return sessionStorage.getItem(name) ?? "";
  } catch {
    return ""; // storage is blocked
  }
}

function write(name, text) {
  try {
    sessionStorage.setItem(name, text);
  } catch {
    // not kept, so a refresh won't lead back
  }
}
