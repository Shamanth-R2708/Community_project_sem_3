import net from 'node:net';

/** A real network line with a speed, a delay and a plug that can be pulled. */
export function slowLine(port, target, { rate = 1e9, delay = 0 } = {}) {
  let free = 0, bytes = 0, dead = false;
  const open = new Set();
  const hold = (from, to, down) => {
    let last = 0;
    from.on('data', (d) => {
      from.pause();
      if (down) { bytes += d.length; free = Math.max(free, performance.now()) + (d.length / rate) * 1000; }
      last = Math.max(last, down ? free : performance.now()) + 0;
      setTimeout(() => { if (!to.destroyed) to.write(d); from.resume(); }, last - performance.now() + delay);
    });
    from.on('end', () => setTimeout(() => to.end(), Math.max(0, last - performance.now()) + delay + 5));
    from.on('error', () => to.destroy());
    from.on('close', () => { open.delete(from); });
    open.add(from);
  };
  const s = net.createServer({ highWaterMark: 4096 }, (c) => {
    if (dead) return c.destroy();
    const up = net.connect({ port: target, host: '127.0.0.1', highWaterMark: 4096 });
    hold(c, up, false); hold(up, c, true);
  });
  return new Promise((r) => s.listen(port, () => r({
    taken: () => { const b = bytes; bytes = 0; return b; },
    cut: () => { dead = true; open.forEach((x) => x.destroy()); },
    mend: () => { dead = false; },
    close: () => { s.close(); open.forEach((x) => x.destroy()); },
  })));
}
