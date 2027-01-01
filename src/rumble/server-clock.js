// The server's clock. It decides when the rat bites, so the mouth on the page has to open by it and not by ours,
// which can be wrong.

export class ServerClock {
  #ahead = 0; // how far the server's clock is ahead of performance.now(), which never jumps

  /**
   * Every message says what time it was when it left. Some take longer than others, and the quickest one is the
   * closest to the truth.
   * @param {number} time
   * @param {boolean} isNewLine forgets the messages before, since this can be another server
   */
  hear(time, isNewLine) {
    const ahead = time - performance.now();
    this.#ahead = isNewLine ? ahead : Math.max(this.#ahead, ahead);
  }

  now() {
    return performance.now() + this.#ahead;
  }
}
