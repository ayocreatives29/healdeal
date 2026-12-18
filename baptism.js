/* Matthew 3:16–17. Multi-angle cinematography combining Astra's establishing & final hero master
   sheets (support.webp, wipe.webp) with water-level side immersion cuts (shot2a–c) and intimate
   low-angle OTS eye/hair-wipe cuts (shot3a–b). The still scene rests on the final pose (pose-11). */
(() => {
  const water = 236;
  const scale = .305;
  const left = 121;
  const top = 91;
  const crownX = left + 377 * scale;
  const crownY = top + 36 * scale;

  function take() {
    return Array.from({ length: 12 }, (_, i) => {
      const u = (i % 3) * 512, v = (Math.floor(i / 3) % 2) * 512;
      return `<g class="pose pose-${i}" clip-path="url(#cell)">
        <use href="#${i < 6 ? 'support' : 'wipe'}" x="${-u}" y="${-v}"/></g>`;
    }).join('');
  }

  function pair() {
    return `<g class="descent"><g transform="translate(${left} ${top}) scale(${scale})">${take()}</g></g>`;
  }

  function runoff() {
    return Array.from({ length: 28 }, (_, i) => {
      const x = 211 + (i * 23 % 54), y = 138 + (i * 17 % 52);
      return `<ellipse cx="${x}" cy="${y}" rx=".48" ry="1.55" style="--fall:${water - y}px;--delay:${6.6 + (i * 13 % 20) * .04}s"/>`;
    }).join('');
  }

  function pose(name, x, y, size) {
    return `<g class="bird-frame ${name}"><g transform="scale(${size}) translate(${-x} ${-y})" clip-path="url(#${name})">
      <use href="#bird-sheet"/></g></g>`;
  }

  function shafts() {
    return Array.from({ length: 29 }, (_, i) => {
      const angle = (i - 14) * 4.9, width = [1.3, 6, 2, 12, 3][i % 5];
      return `<path d="M-1 0 L${-width} 300 H${width} L1 0Z" transform="rotate(${angle})" opacity="${.18 + (i * 7 % 9) * .064}"/>`;
    }).join('');
  }

  function spray() {
    return Array.from({ length: 34 }, (_, i) => {
      const side = i % 2 ? -1 : 1;
      const x = crownX + (i * 19 % 76) - 38;
      const height = 3 + (13 * i % 18);
      return `<circle cx="${x}" cy="${water}" r="${.34 + (i % 5) * .12}"
        style="--dx:${side * (6 + i % 19)}px;--dy:-${height}px;--delay:${6.55 + (i * 17 % 25) * .035}s"/>`;
    }).join('');
  }

  function motes() {
    return Array.from({ length: 44 }, (_, i) => {
      const x = crownX + ((i * 43) % 157) - 78;
      const y = 36 + (i * 37) % 173;
      return `<circle cx="${x}" cy="${y}" r="${.32 + (i % 5) * .14}" style="--delay:${6.2 + (i * 7 % 30) / 10}s"/>`;
    }).join('');
  }

  function ripples() {
    return [145, crownX].map((x, side) => [0, 1, 2].map(i =>
      `<ellipse cx="${x}" cy="${water + 2}" rx="${side ? 54 : 39}" ry="4.4" style="--delay:${6.45 + i * 1.05 + (side ? .35 : 0)}s"/>`).join('')).join('');
  }

  window.baptismSceneSvg = () => `<svg class="bap" viewBox="0 0 400 320" role="img"
    aria-label="John supports Jesus’s back and chest as Jesus pinches his nose and is immersed into the Jordan. John lifts him up. Jesus wipes water from his eyes and hair, lowers both hands to his sides, and heaven opens as a white dove descends and hovers in the light just above his head.">
    <defs>
      <image id="support" href="support.webp" width="1536" height="1024"/>
      <image id="wipe" href="wipe.webp" width="1536" height="1024"/>
      <clipPath id="cell"><rect x="3" y="6" width="506" height="496"/></clipPath>
      <image id="bird-sheet" href="dove.webp" width="1254" height="1254"/>
      <clipPath id="up"><rect width="546" height="605"/></clipPath>
      <clipPath id="spread"><rect x="546" width="708" height="605"/></clipPath>
      <clipPath id="down"><rect y="680" width="620" height="574"/></clipPath>
      <clipPath id="perched"><rect x="665" y="680" width="589" height="574"/></clipPath>
      <clipPath id="surface"><rect x="-50" y="0" width="500" height="${water}"/></clipPath>
      <linearGradient id="falloff" x2="0" y2="1">
        <stop stop-color="#fff"/><stop offset=".44" stop-color="#fff1bc"/><stop offset="1" stop-color="#ffcf5d" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="glory">
        <stop stop-color="white"/><stop offset=".17" stop-color="#fffad9" stop-opacity=".97"/>
        <stop offset=".48" stop-color="#ffd36b" stop-opacity=".52"/><stop offset="1" stop-color="#ffb842" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="mistGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff9e8" stop-opacity="0"/>
        <stop offset=".55" stop-color="#fff5d8" stop-opacity=".34"/>
        <stop offset="1" stop-color="#fff2cb" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="submerge" x2="0" y2="1">
        <stop stop-color="white"/><stop offset=".975" stop-color="white"/><stop offset="1" stop-color="black"/>
      </linearGradient>
      <mask id="water-edge"><rect x="0" width="400" height="${water + 1}" fill="url(#submerge)"/></mask>
      <filter id="river-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3 1.2"/></filter>
      <filter id="soft-rays" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.7"/></filter>
    </defs>

    <g class="cam-rig">
      <g class="L-sky">
        <g transform="translate(${crownX} 6)">
          <g class="heavens">
            <ellipse class="opening" rx="185" ry="143" fill="url(#glory)"/>
            <g class="shafts" fill="url(#falloff)" filter="url(#soft-rays)">${shafts()}</g>
            <path d="M-7 -34H7L65 219H-65Z" fill="url(#falloff)" opacity=".54" filter="url(#soft-rays)"/>
          </g>
        </g>
      </g>
      <g transform="translate(${crownX} ${crownY})">
        <circle class="corona" r="91" fill="url(#glory)"/>
        <g class="arrival" fill="url(#falloff)">${shafts()}</g>
      </g>
      <g clip-path="url(#surface)" mask="url(#water-edge)">
        ${pair()}
      </g>
      <g transform="translate(0 ${water}) scale(1 -.58) translate(0 ${-water})" opacity=".46">
        <g clip-path="url(#surface)" filter="url(#river-blur)">
          ${pair()}
        </g>
      </g>
      <g class="river-mist">
        <ellipse cx="165" cy="${water - 3}" rx="125" ry="9" fill="url(#mistGrad)"/>
        <ellipse cx="265" cy="${water - 1}" rx="110" ry="7" fill="url(#mistGrad)"/>
      </g>
      <g class="river-lines" fill="none" stroke-linecap="round">
        <path stroke="#e3b472" stroke-width="1.5" d="M108 236q20-2 49 0t48 0m7 1q26-3 55-1t26-1"/>
        <path stroke="#52362e" d="M95 238h29m4 2h29m48-2h42m10 1h23m-54 4h18M119 244h16"/>
        <path stroke="#ffefb8" stroke-width=".9" d="M81 239h27m13-2h29m14 4h29m17-2h30m6-2h24m12 3h28"/>
      </g>
      <g class="ripples" fill="none" stroke="#ffedc0" stroke-width=".84">${ripples()}</g>
      <g class="spray" fill="#fff7dc">${spray()}</g>
      <g class="runoff" fill="#fff7df">${runoff()}</g>
      <g class="motes" fill="#fff9d2">${motes()}</g>

      <g transform="translate(${crownX} ${crownY})">
        <g class="bap-dove">
          <ellipse class="bird-light" cy="-15" rx="53" ry="49" fill="url(#glory)"/>
          <g class="flight">
            ${pose('up', 275, 510, .112)}
            ${pose('spread', 894, 510, .119)}
            ${pose('down', 311, 1097, .099)}
          </g>
          ${pose('perched', 887, 1161, .083)}
        </g>
      </g>
    </g>
  </svg>
  <div class="cine-stage" aria-hidden="true">
    <div class="cine-cuts">
      <img class="cine-shot s2a" src="shot2a.webp" alt="" decoding="sync">
      <img class="cine-shot s2b" src="shot2b.webp" alt="" decoding="sync">
      <img class="cine-shot s2c" src="shot2c.webp" alt="" decoding="sync">
      <img class="cine-shot s3a" src="shot3a.webp" alt="" decoding="sync">
      <img class="cine-shot s3b" src="shot3b.webp" alt="" decoding="sync">
      <div class="cine-water-shimmer"></div>
    </div>
    <div class="cine-grade"></div>
    <div class="cine-bokeh"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="cine-flare"></div>
    <div class="cine-bars"><i></i><i></i></div>
  </div>`;

})();
