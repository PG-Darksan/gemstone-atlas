/* ==========================================================================
   GEMSTONE ATLAS — Procedural Faceted SVG Gem Renderer
   Generates museum-grade faceted cuts & optical phenomena per gemstone.
   ========================================================================== */

(function () {
  "use strict";

  function uid(gemId, suffix) {
    return `gem-${gemId}-${suffix}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function renderGemSvg(gem, size) {
    const px = size || 76;
    const c = gem.visual || {};
    const c1 = c.light || "#e8edf2";
    const c2 = c.mid || "#8ca6bf";
    const c3 = c.dark || "#2c4257";
    const stroke = c.stroke || "rgba(255,255,255,0.65)";
    const cut = c.cut || "oval";
    const gId = uid(gem.id, "grad");
    const hId = uid(gem.id, "hi");
    const sId = uid(gem.id, "sh");

    if (cut === "pearl") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="${gId}" cx="36%" cy="32%" r="65%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="32%" stop-color="${c1}"/>
              <stop offset="72%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </radialGradient>
            <radialGradient id="${hId}" cx="68%" cy="74%" r="38%">
              <stop offset="0%" stop-color="${c.overtone || "#F8DCE6"}" stop-opacity="0.58"/>
              <stop offset="100%" stop-color="${c.overtone || "#F8DCE6"}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="52" cy="86" rx="28" ry="6" fill="rgba(25,24,22,0.12)"/>
          <circle cx="50" cy="48" r="34" fill="url(#${gId})" stroke="rgba(160,145,130,0.35)" stroke-width="1"/>
          <circle cx="50" cy="48" r="34" fill="url(#${hId})"/>
          <ellipse cx="38" cy="34" rx="10" ry="6" transform="rotate(-28 38 34)" fill="#FFFFFF" fill-opacity="0.88"/>
          <circle cx="31" cy="42" r="2.2" fill="#FFFFFF" fill-opacity="0.72"/>
        </svg>
      `;
    }

    if (cut === "opal") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="${gId}" cx="40%" cy="35%" r="68%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="55%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </radialGradient>
            <clipPath id="${sId}">
              <ellipse cx="50" cy="48" rx="37" ry="29"/>
            </clipPath>
          </defs>
          <ellipse cx="50" cy="82" rx="31" ry="6" fill="rgba(25,24,22,0.16)"/>
          <ellipse cx="50" cy="48" rx="37" ry="29" fill="url(#${gId})" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>
          <g clip-path="url(#${sId})" opacity="0.88">
            <polygon points="22,42 39,30 46,46 31,56" fill="#00E5C4" fill-opacity="0.72"/>
            <polygon points="44,34 64,26 68,42 49,49" fill="#2F7BFF" fill-opacity="0.76"/>
            <polygon points="36,52 57,46 66,64 42,68" fill="#FF5D3A" fill-opacity="0.74"/>
            <polygon points="62,40 82,36 79,57 61,55" fill="#47F27B" fill-opacity="0.72"/>
            <polygon points="24,56 42,58 34,72 19,65" fill="#FFB82E" fill-opacity="0.68"/>
          </g>
          <ellipse cx="37" cy="34" rx="14" ry="5.5" transform="rotate(-18 37 34)" fill="#FFFFFF" fill-opacity="0.52"/>
        </svg>
      `;
    }

    if (cut === "catseye") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="${gId}" cx="45%" cy="40%" r="62%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="60%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </radialGradient>
            <linearGradient id="${hId}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#FFFDF0" stop-opacity="0"/>
              <stop offset="44%" stop-color="#FFFDF0" stop-opacity="0.22"/>
              <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.96"/>
              <stop offset="56%" stop-color="#FFFDF0" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#FFFDF0" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="84" rx="28" ry="6" fill="rgba(25,24,22,0.14)"/>
          <ellipse cx="50" cy="48" rx="34" ry="30" fill="url(#${gId})" stroke="rgba(255,240,200,0.35)" stroke-width="1"/>
          <ellipse cx="50" cy="48" rx="34" ry="30" fill="url(#${hId})"/>
          <ellipse cx="36" cy="34" rx="9" ry="4" transform="rotate(-24 36 34)" fill="#FFFFFF" fill-opacity="0.48"/>
        </svg>
      `;
    }

    if (cut === "cabochon") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="${gId}" cx="36%" cy="30%" r="68%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="52%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </radialGradient>
          </defs>
          <ellipse cx="50" cy="82" rx="31" ry="6" fill="rgba(25,24,22,0.14)"/>
          <ellipse cx="50" cy="48" rx="36" ry="28" fill="url(#${gId})" stroke="rgba(255,255,255,0.3)" stroke-width="1.2"/>
          <ellipse cx="50" cy="54" rx="28" ry="18" fill="${c1}" fill-opacity="0.22"/>
          <ellipse cx="36" cy="34" rx="14" ry="5.5" transform="rotate(-18 36 34)" fill="#FFFFFF" fill-opacity="0.58"/>
          <circle cx="26" cy="42" r="2.2" fill="#FFFFFF" fill-opacity="0.5"/>
        </svg>
      `;
    }

    if (cut === "round") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="50%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="87" rx="26" ry="5" fill="rgba(25,24,22,0.12)"/>
          <polygon points="50,12 76,23 87,49 76,75 50,86 24,75 13,49 24,23" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="50,24 67,31 74,49 67,67 50,74 33,67 26,49 33,31" fill="${c1}" fill-opacity="0.55" stroke="${stroke}" stroke-width="1"/>
          <polygon points="50,12 67,31 50,24 33,31" fill="#FFFFFF" fill-opacity="0.46"/>
          <polygon points="76,23 87,49 74,49 67,31" fill="${c3}" fill-opacity="0.24"/>
          <polygon points="50,86 76,75 67,67 50,74" fill="${c3}" fill-opacity="0.34"/>
          <polygon points="13,49 24,23 33,31 26,49" fill="#FFFFFF" fill-opacity="0.3"/>
          <polygon points="50,33 61,49 50,65 39,49" fill="#FFFFFF" fill-opacity="0.28"/>
          <line x1="50" y1="12" x2="50" y2="24" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="76" y1="23" x2="67" y2="31" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="87" y1="49" x2="74" y2="49" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="76" y1="75" x2="67" y2="67" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="50" y1="86" x2="50" y2="74" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="24" y1="75" x2="33" y2="67" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="13" y1="49" x2="26" y2="49" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="24" y1="23" x2="33" y2="31" stroke="${stroke}" stroke-width="0.9"/>
          <path d="M29 27 L31 21 L33 27 L39 29 L33 31 L31 37 L29 31 L23 29 Z" fill="#FFFFFF" fill-opacity="0.92"/>
        </svg>
      `;
    }

    if (cut === "emerald") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="10%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="52%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="88" rx="28" ry="5" fill="rgba(25,24,22,0.12)"/>
          <polygon points="30,12 70,12 83,25 83,71 70,84 30,84 17,71 17,25" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="34,20 66,20 75,29 75,67 66,76 34,76 25,67 25,29" fill="${c2}" fill-opacity="0.45" stroke="${stroke}" stroke-width="1"/>
          <polygon points="39,28 61,28 67,34 67,62 61,68 39,68 33,62 33,34" fill="${c1}" fill-opacity="0.52" stroke="${stroke}" stroke-width="0.9"/>
          <polygon points="30,12 70,12 66,20 34,20" fill="#FFFFFF" fill-opacity="0.38"/>
          <polygon points="17,25 30,12 34,20 25,29" fill="#FFFFFF" fill-opacity="0.28"/>
          <polygon points="70,84 83,71 75,67 66,76" fill="${c3}" fill-opacity="0.45"/>
          <polygon points="39,28 61,28 50,44 33,34" fill="#FFFFFF" fill-opacity="0.32"/>
          <line x1="30" y1="12" x2="39" y2="28" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="70" y1="12" x2="61" y2="28" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="83" y1="25" x2="67" y2="34" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="83" y1="71" x2="67" y2="62" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="70" y1="84" x2="61" y2="68" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="30" y1="84" x2="39" y2="68" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="17" y1="71" x2="33" y2="62" stroke="${stroke}" stroke-width="0.8"/>
          <line x1="17" y1="25" x2="33" y2="34" stroke="${stroke}" stroke-width="0.8"/>
        </svg>
      `;
    }

    if (cut === "cushion") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="12%" y1="12%" x2="88%" y2="88%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="50%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="87" rx="28" ry="5" fill="rgba(25,24,22,0.12)"/>
          <path d="M26,16 Q50,11 74,16 Q86,28 84,50 Q86,72 74,82 Q50,87 26,82 Q14,72 16,50 Q14,28 26,16 Z" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="32,26 68,26 74,50 68,72 32,72 26,50" fill="${c1}" fill-opacity="0.42" stroke="${stroke}" stroke-width="1"/>
          <polygon points="32,26 68,26 50,48" fill="#FFFFFF" fill-opacity="0.34"/>
          <polygon points="68,26 74,50 50,48" fill="${c3}" fill-opacity="0.22"/>
          <polygon points="32,72 68,72 50,48" fill="${c3}" fill-opacity="0.32"/>
          <line x1="26" y1="16" x2="32" y2="26" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="74" y1="16" x2="68" y2="26" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="74" y1="82" x2="68" y2="72" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="26" y1="82" x2="32" y2="72" stroke="${stroke}" stroke-width="0.9"/>
          <path d="M31 27 L32.5 23 L34 27 L38 28.5 L34 30 L32.5 34 L31 30 L27 28.5 Z" fill="#FFFFFF" fill-opacity="0.88"/>
        </svg>
      `;
    }

    if (cut === "trillion") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="50%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="86" rx="28" ry="5" fill="rgba(25,24,22,0.12)"/>
          <polygon points="50,13 87,77 13,77" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>
          <polygon points="50,29 73,69 27,69" fill="${c1}" fill-opacity="0.48" stroke="${stroke}" stroke-width="1"/>
          <polygon points="50,13 73,69 50,29" fill="#FFFFFF" fill-opacity="0.28"/>
          <polygon points="50,13 27,69 50,29" fill="#FFFFFF" fill-opacity="0.4"/>
          <polygon points="27,69 73,69 87,77 13,77" fill="${c3}" fill-opacity="0.34"/>
          <line x1="50" y1="13" x2="50" y2="29" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="87" y1="77" x2="73" y2="69" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="13" y1="77" x2="27" y2="69" stroke="${stroke}" stroke-width="0.9"/>
        </svg>
      `;
    }

    if (cut === "colorchange") {
      // Alexandrite dual-lighting split showcase (daylight emerald-teal + incandescent ruby-violet)
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="0%" y1="15%" x2="100%" y2="85%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="48%" stop-color="${c2}"/>
              <stop offset="54%" stop-color="${c.shiftMid || "#8B2C68"}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="86" rx="28" ry="5" fill="rgba(25,24,22,0.13)"/>
          <polygon points="50,14 78,26 86,49 78,72 50,84 22,72 14,49 22,26" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="50,25 69,34 74,49 69,64 50,73 31,64 26,49 31,34" fill="#FFFFFF" fill-opacity="0.16" stroke="${stroke}" stroke-width="1"/>
          <polygon points="50,25 69,34 50,73 31,64 26,49 31,34" fill="#FFFFFF" fill-opacity="0.14"/>
          <line x1="50" y1="14" x2="50" y2="25" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="78" y1="26" x2="69" y2="34" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="86" y1="49" x2="74" y2="49" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="78" y1="72" x2="69" y2="64" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="50" y1="84" x2="50" y2="73" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="22" y1="72" x2="31" y2="64" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="14" y1="49" x2="26" y2="49" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="22" y1="26" x2="31" y2="34" stroke="${stroke}" stroke-width="0.9"/>
          <path d="M33 29 L34.5 24 L36 29 L41 30.5 L36 32 L34.5 37 L33 32 L28 30.5 Z" fill="#FFFFFF" fill-opacity="0.9"/>
        </svg>
      `;
    }

    if (cut === "pear") {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="${gId}" x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stop-color="${c1}"/>
              <stop offset="55%" stop-color="${c2}"/>
              <stop offset="100%" stop-color="${c3}"/>
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="88" rx="22" ry="5" fill="rgba(25,24,22,0.12)"/>
          <path d="M50,11 C64,28 79,48 76,65 C73,78 63,86 50,86 C37,86 27,78 24,65 C21,48 36,28 50,11 Z" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
          <polygon points="50,24 66,55 59,74 41,74 34,55" fill="${c1}" fill-opacity="0.46" stroke="${stroke}" stroke-width="1"/>
          <polygon points="50,24 66,55 50,55" fill="#FFFFFF" fill-opacity="0.28"/>
          <polygon points="50,24 34,55 50,55" fill="#FFFFFF" fill-opacity="0.4"/>
          <polygon points="34,55 66,55 59,74 41,74" fill="${c3}" fill-opacity="0.26"/>
          <line x1="50" y1="11" x2="50" y2="24" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="76" y1="65" x2="66" y2="55" stroke="${stroke}" stroke-width="0.9"/>
          <line x1="24" y1="65" x2="34" y2="55" stroke="${stroke}" stroke-width="0.9"/>
        </svg>
      `;
    }

    // Default: Classic Oval Faceted Cut
    return `
      <svg width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="${gId}" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="52%" stop-color="${c2}"/>
            <stop offset="100%" stop-color="${c3}"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="87" rx="25" ry="5" fill="rgba(25,24,22,0.12)"/>
        <polygon points="50,12 75,24 83,49 75,74 50,86 25,74 17,49 25,24" fill="url(#${gId})" stroke="${stroke}" stroke-width="1.3"/>
        <polygon points="50,24 66,33 71,49 66,65 50,74 34,65 29,49 34,33" fill="${c1}" fill-opacity="0.45" stroke="${stroke}" stroke-width="1"/>
        <polygon points="50,24 66,33 50,49 34,33" fill="#FFFFFF" fill-opacity="0.36"/>
        <polygon points="50,74 66,65 50,49 34,65" fill="${c3}" fill-opacity="0.28"/>
        <line x1="50" y1="12" x2="50" y2="24" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="75" y1="24" x2="66" y2="33" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="83" y1="49" x2="71" y2="49" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="75" y1="74" x2="66" y2="65" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="50" y1="86" x2="50" y2="74" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="25" y1="74" x2="34" y2="65" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="17" y1="49" x2="29" y2="49" stroke="${stroke}" stroke-width="0.9"/>
        <line x1="25" y1="24" x2="34" y2="33" stroke="${stroke}" stroke-width="0.9"/>
        <path d="M32 28 L33.5 23 L35 28 L40 29.5 L35 31 L33.5 36 L32 31 L27 29.5 Z" fill="#FFFFFF" fill-opacity="0.88"/>
      </svg>
    `;
  }

  window.renderGemSvg = renderGemSvg;
})();
