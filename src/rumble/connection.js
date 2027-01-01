// The line to the server. While we want a seat it keeps one open, whatever happens in between: it tries again when
// a line breaks or goes quiet, and it moves to a new one before the server has to end the old one.

const CHECK_EVERY = 250; // all times are in ms

/** How long a new line may take to open, and then to get us a seat. It's longer after every failure. */
const FIRST_PATIENCE = 6000;
const MOST_PATIENCE = 30000;

/** A server that sends beats says something every few seconds. A line that stays quiet for this long is dead. */
const LONGEST_QUIET = 10000;

/** How long to wait before trying again. Each failure doubles it. */
const FIRST_PAUSE = 250;
const LONGEST_PAUSE = 8000;

const GOOD_LINE = 5000; // once a seat has lasted this long, failures count from the beginning again
const MOST_FAILURES = 25; // in a row, which takes at least two and a half minutes
const MOVE_AGAIN_AFTER = 5000; // if moving to a new line didn't work

/** One WebSocket, and what we know about it. */
class Line {
  heardAt = Date.now(); // the last sign of life. This clock also goes on while a device sleeps
  seatedAt = null; // when we got our seat on it
  movesAt = Infinity; // when it's time for the next line
  isBeingLeft = false; // the next line has asked for our seat
  #socket;

  constructor(address, { onOpen, onMessage, onEnd }) {
    this.#socket = new WebSocket(address);
    this.#socket.onopen = () => {
      this.heardAt = Date.now();
      onOpen(this);
    };
    this.#socket.onmessage = ({ data }) => {
      this.heardAt = Date.now();
      onMessage(this, JSON.parse(data));
    };
    this.#socket.onclose = onEnd;
  }

  get isOpen() {
    return this.#socket.readyState === WebSocket.OPEN;
  }

  get hasEnded() {
    return this.#socket.readyState > WebSocket.OPEN;
  }

  send(message) {
    if (this.isOpen) this.#socket.send(JSON.stringify(message));
  }

  end() {
    this.#socket.close();
  }
}

export class Connection {
  #address;
  #listeners;
  #seat = null; // what we ask for on every new line, or null while we don't want a seat
  #line = null; // the one in use
  #nextLine = null; // the one we're moving to
  #hasBeats = false; // the server sends beats
  #failures = 0; // in a row
  #tryAgainAt = 0;

  /**
   * @param {string} address
   * @param {object} listeners
   * @param {Function} listeners.onMessage gets everything the server says to us
   * @param {Function} listeners.onLost we have no seat right now, and are trying to get it back
   * @param {Function} listeners.onGiveUp we've stopped trying
   */
  constructor(address, listeners) {
    this.#address = address;
    this.#listeners = listeners;
    setInterval(() => this.#check(), CHECK_EVERY);
    addEventListener("online", () => {
      if (this.#line?.seatedAt) this.#line.movesAt = 0; // it can still be on the network we had before
      this.#tryNow();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) this.#tryNow();
    });
  }

  /** Asks for a seat, and keeps us in it from then on. */
  join(seat) {
    this.#seat = seat;
    this.#failures = 0;
    this.#tryAgainAt = 0;
    if (this.#line) this.#askForSeat(this.#line);
    this.#check();
  }

  /** Nothing is sent while there's no line. */
  send(message) {
    this.#line?.send(message);
  }

  leave() {
    this.#line?.send({ t: "leave" });
    this.#nextLine?.send({ t: "leave" });
    this.stop();
  }

  /** Lets go of the line, but not of the seat. */
  stop() {
    this.#line?.end();
    this.#nextLine?.end();
    this.#seat = null;
    this.#line = null;
    this.#nextLine = null;
  }

  /** Looks after both lines, a few times a second and whenever one of them ends. */
  #check() {
    if (this.#nextLine && this.#isBroken(this.#nextLine)) this.#stay();
    if (this.#line && this.#isBroken(this.#line)) this.#lose();
    if (!this.#seat) return;

    const now = Date.now();
    if (!this.#line) {
      if (now >= this.#tryAgainAt) this.#line = this.#openLine();
    } else if (!this.#nextLine && now >= this.#line.movesAt) {
      this.#nextLine = this.#openLine();
    }
  }

  #openLine() {
    return new Line(this.#address, {
      onOpen: (line) => this.#askForSeat(line),
      onMessage: (line, message) => this.#hear(line, message),
      onEnd: () => this.#check(),
    });
  }

  #askForSeat(line) {
    if (line === this.#nextLine) this.#line.isBeingLeft = true;
    line.send({ t: "join", ...this.#seat });
  }

  #isBroken(line) {
    if (line.hasEnded) return true;
    const quiet = Date.now() - line.heardAt;
    if (line.seatedAt) return this.#hasBeats && quiet > LONGEST_QUIET;
    return quiet > Math.min(FIRST_PATIENCE * 1.5 ** this.#failures, MOST_PATIENCE);
  }

  #hear(line, message) {
    if (message.t === "beat") {
      line.send(message); // tells the server that we're still here
      this.#check(); // browsers slow down the timer of a hidden tab, but not its messages
      return;
    }

    if (line === this.#nextLine) {
      if (message.t === "no") this.#stay();
      if (message.t !== "you") return;
      this.#line.end();
      this.#line = line;
      this.#nextLine = null;
    }
    if (line !== this.#line) return; // one we've let go of

    if (message.t === "no") {
      // The server tells an old line when its seat is taken. That was us, even if the new line has broken since.
      if (line.isBeingLeft) {
        this.#lose();
        return;
      }
      this.stop();
    }
    if (message.t === "you") this.#settle(message);
    this.#listeners.onMessage(message);
  }

  /** We have a seat. From now on every new line asks for this one. */
  #settle({ code, lasts = Infinity }) {
    this.#seat = { ...this.#seat, how: undefined, code };
    this.#hasBeats = lasts < Infinity; // a server that says how long a line lasts sends them too
    this.#line.seatedAt = Date.now();
    this.#line.movesAt = Date.now() + lasts;
  }

  /** The line we wanted to move to is no good. */
  #stay() {
    this.#nextLine.end();
    this.#nextLine = null;
    this.#line.movesAt = Date.now() + MOVE_AGAIN_AFTER;
  }

  /** The line in use is no good any more. If we were already moving, the next one may still get us our seat. */
  #lose() {
    const { seatedAt } = this.#line;
    const wasGood = seatedAt && Date.now() - seatedAt > GOOD_LINE;
    this.#failures = wasGood ? 1 : this.#failures + 1;
    const pause = Math.min(FIRST_PAUSE * 2 ** (this.#failures - 1), LONGEST_PAUSE);
    this.#tryAgainAt = Date.now() + pause;
    setTimeout(() => this.#check(), pause); // in a hidden tab, the timer that repeats can be a minute late
    this.#line.end();
    this.#line = this.#nextLine;
    this.#nextLine = null;

    if (this.#failures < MOST_FAILURES) {
      this.#listeners.onLost();
    } else {
      this.stop();
      this.#listeners.onGiveUp();
    }
  }

  /** The network is back, or the player is, so there's no reason to wait any longer. */
  #tryNow() {
    const isOpening = this.#line && !this.#line.isOpen;
    if (isOpening) {
      this.#line.end(); // it may have started on a network that's gone
      this.#line = null;
    }
    this.#failures = 0;
    this.#tryAgainAt = 0;
    this.#check();
  }
}
