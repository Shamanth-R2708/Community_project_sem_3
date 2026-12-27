import { set } from '../lib/state.js';
import { net } from '../lib/api.js';
import { connect, hangUp, refresh } from '../lib/live.js';
import { setLang } from '../lib/i18n.js';

// What the simulation page may do to a frame besides pressing its buttons.
window.sim = {
  /** Pull out the network cable, or put it back. */
  cut(off) {
    net.cut = off;
    set({ online: !off });
    if (off) hangUp(); else { connect(); refresh(); }
  },
  lang: setLang,
};
