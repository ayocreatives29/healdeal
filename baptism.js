/* Divine Life: the Today scene. Matthew 3:16–17.
   Jesus rises out of the Jordan beside John the Baptist, the heavens open in golden-white light,
   and the Spirit descends like a dove and rests on Him.
   Backlit silhouettes, drawn in SVG; the story is played by CSS (see .baptism.play in styles.css).
   The painted river sits behind the independently animated SVG layers. */
(function () {
  const W = 400, WATER = 236;   // viewBox width; the Jordan's surface

  // Light rays fanning down from the opened heavens.
  function rays() {
    let out = '';
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = (-68 + (136 / (n - 1)) * i) * Math.PI / 180;
      const L = 360, w = 7 + (i % 3) * 5;
      const x = L * Math.sin(a), y = L * Math.cos(a), dx = w * Math.cos(a), dy = w * Math.sin(a);
      out += `<path d="M0 0 L${(x - dx).toFixed(1)} ${(y + dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y - dy).toFixed(1)} Z" opacity="${(0.5 + (i % 2) * 0.35).toFixed(2)}"/>`;
    }
    return out;
  }

  // Jesus, waist-deep, body facing us, head lifted towards heaven (profile to the left), long hair and beard.
  // One continuous outline for shoulders, arms and torso keeps the silhouette organic rather than built from parts.
  const JESUS = `
    <g id="bapJesus" fill="currentColor">
      <path d="M243 127.6C236.5 127.4 232 130.6 230.8 135.6L229.4 139.2L226.2 143.6L228.7 145L227.6 147.3L229.1 148.4L227.9 150.6C227 155 229.6 159.6 234 161.8C237.6 163.4 241.6 163 245 161L247 164C252 165.5 259 167.5 265 171C263.5 166 261.6 160.5 260.6 154C259.6 147 260.6 139 256.4 133.2C253.4 129.2 248.6 127.6 243 127.6Z"/>
      <path d="M235 156L234 164C226 167 216 169 210 173C205 176 203 182 203 189C203 198 201 206 199 213C197 219 194 224 192 228C190 231 193 234 196 233C199 232 201 229 202 226C204 221 207 215 209 209C210 203 211 197 212 192L214 190C215 200 217 214 219 226L220 240L262 240L263 226C265 214 267 200 268 190L269 192C269.6 197 270.4 203 271 209C273 215 276 221 278 226C279 229 281 232 284 233C287 234 290 231 288 228C286 224 283 219 281 213C279 206 277 198 277 189C277 182 275 176 270 173C264 169 254 167 247 164L247 158Z"/>
      <path d="M198 220Q193 226 188 227L180 230Q179 232 182 232L189 231L182 235Q182 237 187 236L198 233L201 228Z"/>
      <path d="M282 220Q287 226 292 227L300 230Q301 232 298 232L291 231L298 235Q298 237 293 236L282 233L279 228Z"/>
      <path d="M242 154L254 154L265 171L245 166Z"/>
      <path fill="#493735" d="M224 168Q210 174 213 192L216 212Q223 192 224 168M219 222Q249 199 257 168L267 172Q256 212 235 239H219Z"/>
      <path fill="#966944" d="M218 223Q250 194 257 168L259 169Q247 205 218 223M264 180Q256 212 240 225Q260 199 264 180"/>
    </g>`;

  // John, a little to the left, in profile facing Jesus: camel-hair garment, long beard, reed cross in his far hand.
  // His near arm is drawn separately so it can lift from the water into a blessing.
  const JOHN = `
    <g id="bapJohn" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path fill="none" stroke-width="2.4" d="M138.6 236L141.6 94"/>
      <path fill="none" stroke-width="2.2" d="M134.6 105.6L148.4 106.2"/>
      <path fill="none" stroke-width="8.2" d="M156.8 172Q151.6 182 148.6 192"/>
      <path fill="none" stroke-width="6.6" d="M148.6 192Q145 191 141.6 188.4"/>
      <ellipse cx="140.8" cy="187.6" rx="3.4" ry="4.4" stroke="none"/>
      <path stroke="none" d="M168 119.5C175.6 119 181.4 123.2 182.6 129.8L184.2 132.6L187.4 137L184.8 138.4L185.8 140.6L184.2 141.8L185.4 143.4C186.6 150 184.6 157.4 180 163.4L179.2 167.6L176.8 164.4L175 168.4L173.4 164L169.6 162.4L163 161L159.6 160L154 163.6L154.6 157.4L150.6 159.6L152.6 153.6L149.4 154C153 148 154.6 141 154.8 133.6C155 126 160 119.6 168 119.5Z"/>
      <path stroke="none" d="M160 159C152 163 147.5 170 146.8 179C146 192 147.6 214 148.6 240L186 240C185.6 226 186.8 212 187.6 199C188.4 187 186.4 176 181 169C177.6 165 173 162.6 169 162Z"/>
      <path stroke="none" d="M147.4 181L143.4 183.6L147.2 184.6L143 187.8L147 188.6L143.4 192.2L147.2 192.8L144 196.4L147.6 197L145 200.6L148 201Z"/>
      <path stroke="none" fill="#523e32" d="M155 169Q160 162 171 162Q150 191 157 231Q146 188 155 169M178 168Q164 183 164 206Q170 181 178 168"/>
    </g>
    <g id="bapJohnArm" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path stroke="none" d="M175 171Q178 165 186 162L193 157Q198 145 202.5 130L202 125L200 121Q200 119.5 201.5 120.5L204 124L205 117Q206 115 207 117L206.6 122L209 115Q210.8 114 210.6 116L209 123L212 118Q214 117 213.6 119L210.8 126L211.8 124Q213.8 123 213 125L208 132Q205 154 199.5 161Q191 170 180 176Z"/>
      <path stroke="none" fill="#674935" d="M175 166Q181 162 187 161L192 171L180 181L176 184Q178 174 175 166"/>
      <path stroke="none" fill="#372b29" d="M180 166L186 177L180 181Z"/>
    </g>`;

  // The dove: wings raised, primary feathers splayed at the tips, fan tail. Seen from the front as it descends.
  const DOVE = `
    <g class="dove-wing dove-wing-l"><path d="M-4-2C-10-12-18-19-26-21C-34-24-43-27-51-27L-45-23L-50-21.5L-43-18.6L-48-16L-40.6-14L-44.6-10.6L-37-9.6L-39.6-5.6L-32-5.4L-32.6-1.6L-25.6-2L-24.6 1.6L-18-.4L-16 2.8L-10 1.2L-5 3Z"/>
      <path class="feather" d="M-26-21L-45-23M-25-17.6L-43-18.6M-22-13.4L-40.6-14M-19-9L-37-9.6M-15-5L-32-5.4"/></g>
    <g class="dove-wing dove-wing-r"><path d="M4-2C10-12 18-19 26-21C34-24 43-27 51-27L45-23L50-21.5L43-18.6L48-16L40.6-14L44.6-10.6L37-9.6L39.6-5.6L32-5.4L32.6-1.6L25.6-2L24.6 1.6L18-.4L16 2.8L10 1.2L5 3Z"/>
      <path class="feather" d="M26-21L45-23M25-17.6L43-18.6M22-13.4L40.6-14M19-9L37-9.6M15-5L32-5.4"/></g>
    <path d="M-5 12L-9.4 28L-5.6 26.4L-3 30.2L0 27L3 30.2L5.6 26.4L9.4 28L5 12Z"/>
    <ellipse cx="0" cy="2.4" rx="7.4" ry="12.2"/>
    <circle cx="0" cy="-12" r="5.2"/>
    <circle class="eye" cx="-2.1" cy="-13" r=".75"/><circle class="eye" cx="2.1" cy="-13" r=".75"/>
    <path class="beak" d="M-1.4-10L0-7.2L1.4-10Z"/>`;

  window.baptismSceneSvg = function () {
    return `<svg class="bap" viewBox="0 0 ${W} 320" role="img" aria-label="Jesus rises out of the river Jordan beside John the Baptist. The heavens open in golden light and the Spirit descends like a dove upon Him.">
    <defs>
      <radialGradient id="bapBurst"><stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#fff8e2" stop-opacity=".97"/>
        <stop offset=".4" stop-color="#ffdf86" stop-opacity=".6"/><stop offset=".7" stop-color="#ffc44e" stop-opacity=".2"/><stop offset="1" stop-color="#ffc44e" stop-opacity="0"/></radialGradient>
      <radialGradient id="bapRayFade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="340"><stop offset="0" stop-color="#fff" stop-opacity=".95"/>
        <stop offset=".45" stop-color="#ffeab0" stop-opacity=".45"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="bapSkyGlow" gradientUnits="userSpaceOnUse" cx="240" cy="-10" r="330"><stop offset="0" stop-color="#fffdf5" stop-opacity=".95"/>
        <stop offset=".35" stop-color="#ffe9b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <linearGradient id="bapBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/>
        <stop offset=".7" stop-color="#ffe7a8" stop-opacity=".4"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient>
      <radialGradient id="bapHalo"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe7a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <linearGradient id="bapDoveShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3ead8"/></linearGradient>
      <filter id="bapRim" x="-20%" y="-20%" width="140%" height="140%"><feMorphology operator="dilate" radius=".7"/><feGaussianBlur stdDeviation="1.3"/></filter>
      <filter id="bapBlur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
      <filter id="bapReflect" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4 1.5"/></filter>
      <filter id="bapDoveGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur in="SourceAlpha" stdDeviation="5" result="b"/>
        <feFlood flood-color="#fff4d2" flood-opacity=".95"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="bapAbove"><rect x="-600" y="-400" width="1600" height="${400 + WATER}"/></clipPath>
      <clipPath id="bapBelow"><rect x="-600" y="${WATER}" width="1600" height="200"/></clipPath>
      ${JESUS}${JOHN}
    </defs>

    <g class="L-sky">
    <rect class="bap-skyglow" x="-600" y="-60" width="1600" height="${WATER + 60}" fill="url(#bapSkyGlow)"/>
    <g transform="translate(240 -8)"><g class="bap-rays-in"><g class="bap-rays" fill="url(#bapRayFade)">${rays()}</g></g></g>
    <circle class="bap-core" cx="240" cy="-8" r="190" fill="url(#bapBurst)"/>
    </g>
    <g class="bap-glint" fill="none" stroke="#ffe7a2" stroke-width=".85" stroke-linecap="round">
      <path d="M119 237q35 3 79 0m-53 4h26m32-5q37 4 84 0m-72 6h28m9 1h16"/>
    </g>

    <g clip-path="url(#bapBelow)" class="bap-reflection" filter="url(#bapReflect)">
      <g transform="translate(0 ${WATER * 2}) scale(1 -1)">
        <use href="#bapJohn"/><g class="bap-john-arm"><use href="#bapJohnArm"/></g>
        <g class="bap-rise"><use href="#bapJesus"/></g>
      </g>
    </g>

    <g class="bap-ripples" fill="none">
      <ellipse class="rip r1" cx="240" cy="${WATER + 1}" rx="40" ry="6"/><ellipse class="rip r2" cx="240" cy="${WATER + 1}" rx="40" ry="6"/><ellipse class="rip r3" cx="240" cy="${WATER + 1}" rx="40" ry="6"/>
    </g>

    <path class="bap-beam" d="M229-12L251-12L280 150L200 150Z" fill="url(#bapBeam)"/>

    <g clip-path="url(#bapAbove)">
      <use href="#bapJohn" class="bap-rim"/><g class="bap-john-arm"><use href="#bapJohnArm" class="bap-rim"/></g>
      <use href="#bapJohn" class="bap-body"/><g class="bap-john-arm"><use href="#bapJohnArm" class="bap-body"/></g>
      <g class="bap-rise">
        <circle class="bap-halo" cx="243" cy="145" r="32" fill="url(#bapHalo)"/>
        <use href="#bapJesus" class="bap-rim"/>
        <use href="#bapJesus" class="bap-body"/>
      </g>
    </g>

    <g fill="none" stroke-linecap="round">
      <path stroke="#f4c680" stroke-width="1.5" opacity=".78" d="M132 236Q143 235 159 236T193 236M197 236Q224 238 237 236T283 236M290 237L313 236"/>
      <path stroke="#412f34" opacity=".75" d="M146 238H179M224 240H249M260 238H279M211 244H228M154 242H168"/>
      <path stroke="#fff0b3" stroke-width=".8" d="M121 239H141M164 240H192M187 244H208M213 238H236M259 244H279M288 240H302"/>
    </g>
    <g class="bap-drips">${[[212, 176], [222, 194], [266, 176], [262, 194], [240, 168], [203, 206], [278, 206], [252, 170], [196, 228]].map(([x, y], i) =>
      `<ellipse class="drip d${i}" cx="${x}" cy="${y}" rx=".9" ry="1.7" style="--fall:${WATER - y}px"/>`).join('')}</g>

    <g transform="translate(241 82) scale(.82)"><g class="bap-dove"><g class="bap-dove-bob" filter="url(#bapDoveGlow)" fill="url(#bapDoveShade)">${DOVE}</g></g></g>
  </svg>`;
  };

  // Play the scene (again). Removing and re-adding the class restarts every CSS animation.
  window.playBaptism = function (el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.remove('play');
    void el.getBoundingClientRect();
    el.classList.add('play');
  };
})();
