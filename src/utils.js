/* Helpers: storage parsing, order merge, IST time engine, signed QR, dish artwork. Owner: Person 4 */
function randomTokenSuffix(length = 3) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  try {
    const bytes = new Uint8Array(length);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  } catch {
    out = '';
    for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function safeJsonParse(raw, fallback) {
  try {
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Atomic Cross-Tab Merge Helpers
 */
function isValidOrder(o) {
  return Boolean(
    o && typeof o.token === 'string' && typeof o.signedQrPayload === 'string' &&
    typeof o.studentUsn === 'string' && typeof o.slotId === 'string' && typeof o.slotLabel === 'string' &&
    Array.isArray(o.tickets) &&
    o.tickets.every((tk) => tk && CANTEEN_META[tk.canteenId] && Array.isArray(tk.items) &&
      tk.items.every((i) => i && typeof i.name === 'string' && Number.isFinite(i.qty) && Number.isFinite(i.unitPrice)))
  );
}

function mergeOrdersAtomically(localOrders, incomingOrders) {
  const map = new Map();
  (localOrders || []).filter(isValidOrder).forEach((ord) => map.set(ord.token, ord));
  (incomingOrders || []).filter(isValidOrder).forEach((inc) => {
    const existing = map.get(inc.token);
    if (!existing) {
      map.set(inc.token, inc);
      return;
    }
    const existingTime = existing.updatedAtMs || existing.createdAtMs || 0;
    const incomingTime = inc.updatedAtMs || inc.createdAtMs || 0;
    if (incomingTime >= existingTime) {
      map.set(inc.token, inc);
    }
  });
  return Array.from(map.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

function mergeMenuAtomically(localMenu, incomingMenu) {
  const map = new Map();
  (localMenu || []).forEach((item) => map.set(item.id, item));
  (incomingMenu || []).forEach((inc) => {
    const existing = map.get(inc.id);
    if (!existing || (inc.updatedAtMs || 0) >= (existing.updatedAtMs || 0)) {
      map.set(inc.id, inc);
    }
  });
  return Array.from(map.values()).sort(
    (a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)
  );
}

/**
 * Pure IST (Asia/Kolkata) Time, Cutoff & Capacity Engine
 */
const ISTEngine = {
  getNowIST() {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(Date.now() + (Number(localStorage.getItem(STORAGE_KEYS.DEMO_CLOCK)) || 0)))
      .forEach((x) => { p[x.type] = x.value; });
    return new Date(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  },

  formatISTDateKey(istDate) {
    const y = istDate.getFullYear();
    const m = String(istDate.getMonth() + 1).padStart(2, '0');
    const d = String(istDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  getCampusOperatingState(istDate) {
    const day = istDate.getDay();
    const dateKey = this.formatISTDateKey(istDate);
    const minsNow = istDate.getHours() * 60 + istDate.getMinutes();

    const isSunday = day === 0;
    const isHoliday = RVU_HOLIDAYS_IST.includes(dateKey);
    const isAfterHours = minsNow >= KITCHEN_CLOSE_MINS;

    return {
      ist: istDate,
      dateKey,
      minsNow,
      isClosedNow: isSunday || isHoliday || isAfterHours,
      reason: isSunday
        ? 'Sunday Closed: Scheduling for Monday Morning Break'
        : isHoliday
          ? 'RVU Campus Holiday: Next Working Day Pre-Orders Open'
          : isAfterHours
            ? 'Kitchens Closed (' + KITCHEN_CLOSE_LABEL + ' IST): Tomorrow’s Slots Open'
            : 'Kitchens Open • Accepting IST Break Pre-Orders'
    };
  },

  evaluateAvailableSlots(resolvedCartLines, orders, operatingState, maxCartPrepMins) {
    const cartCanteenIds = [...new Set(resolvedCartLines.map((l) => l.dish.canteenId))];
    const targetCanteens =
      cartCanteenIds.length > 0 ? cartCanteenIds : Object.keys(CANTEEN_META);

    // Order tokens look like RVU-YYMMDD-NNN-xxx, so only orders from the current IST day count.
    // Without this, yesterday's orders would keep today's slots full forever.
    const dateKey = operatingState.dateKey; // YYYY-MM-DD
    const dayPrefix = `RVU-${dateKey.slice(2, 4)}${dateKey.slice(5, 7)}${dateKey.slice(8, 10)}-`;

    return BREAK_SLOTS_CONFIG.map((slot) => {
      let minRemaining = slot.capacityPerCanteen;
      targetCanteens.forEach((cid) => {
        const booked = orders.filter(
          (o) =>
            !['Cancelled', 'Rejected'].includes(o.overallStatus) &&
            typeof o.token === 'string' && o.token.startsWith(dayPrefix) &&
            o.slotId === slot.id &&
            (o.tickets || []).some((t) => t.canteenId === cid)
        ).length;
        const rem = Math.max(0, slot.capacityPerCanteen - booked);
        if (rem < minRemaining) minRemaining = rem;
      });

      if (minRemaining <= 0) {
        return {
          ...slot,
          available: false,
          remaining: 0,
          disabledReason: 'Slot Full (Capacity Reached)'
        };
      }

      if (operatingState.isClosedNow) {
        if (slot.isRolling) {
          return {
            ...slot,
            available: false,
            remaining: minRemaining,
            disabledReason: 'Unavailable while kitchens are closed'
          };
        }
        return {
          ...slot,
          effectiveLabel: `Next Working Day • ${slot.label}`,
          available: true,
          remaining: minRemaining,
          disabledReason: ''
        };
      }

      if (slot.isRolling) {
        const readyMins = operatingState.minsNow + Math.max(12, maxCartPrepMins);
        if (readyMins > KITCHEN_CLOSE_MINS) {
          return {
            ...slot,
            available: false,
            remaining: minRemaining,
            disabledReason: 'Past ' + KITCHEN_CLOSE_LABEL + ' IST kitchen cutoff'
          };
        }
        const h = Math.floor(readyMins / 60);
        const m = readyMins % 60;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return {
          ...slot,
          effectiveLabel: `Next Available (~${Math.max(12, maxCartPrepMins)}m prep • ~${h12}:${String(m).padStart(2, '0')} ${ampm} IST)`,
          available: true,
          remaining: minRemaining,
          disabledReason: ''
        };
      }

      const slotMins = slot.hour * 60 + slot.minute;
      const cutoffMins = slotMins - slot.cutoffMins;
      const minsToCutoff = cutoffMins - operatingState.minsNow;

      if (minsToCutoff < 0) {
        const ch = Math.floor(cutoffMins / 60);
        const cm = cutoffMins % 60;
        return {
          ...slot,
          effectiveLabel: slot.label,
          available: false,
          remaining: minRemaining,
          disabledReason: `Cutoff passed at ${ch}:${String(cm).padStart(2, '0')} IST`
        };
      }

      if (operatingState.minsNow + maxCartPrepMins > slotMins) {
        return {
          ...slot,
          effectiveLabel: slot.label,
          available: false,
          remaining: minRemaining,
          disabledReason: `Needs ${maxCartPrepMins}m prep (too close to bell)`
        };
      }

      return {
        ...slot,
        effectiveLabel: slot.label,
        available: true,
        remaining: minRemaining,
        minsToCutoff,
        disabledReason: ''
      };
    });
  }
};

/**
 * Pure Deterministic Signed QR Matrix Generator (Emerald & Terracotta Coral Modules)
 */
const QRGenerator = {
  computeSignatureHash(str) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).toUpperCase().slice(0, 8);
  },

  generateMatrixQRSVG(payload, sizePx = 144) {
    const size = 21;
    const grid = Array.from({ length: size }, () => Array(size).fill(0));

    const placeFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          if (r === -1 || r === 7 || c === -1 || c === 7) {
            grid[rr][cc] = 2;
          } else if (
            r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          ) {
            grid[rr][cc] = 1;
          } else {
            grid[rr][cc] = 2;
          }
        }
      }
    };

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      grid[6][i] = i % 2 === 0 ? 1 : 2;
      grid[i][6] = i % 2 === 0 ? 1 : 2;
    }

    const fullSeed = `${payload}|${this.computeSignatureHash(payload)}`;
    const bits = [];
    for (let i = 0; i < fullSeed.length; i++) {
      const code = fullSeed.charCodeAt(i);
      for (let b = 7; b >= 0; b--) {
        bits.push((code >> b) & 1);
      }
    }

    let bitIdx = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 0) {
          const bit = bits[bitIdx % bits.length] ^ ((r + c) % 3 === 0 ? 1 : 0);
          grid[r][c] = bit ? 1 : 2;
          bitIdx++;
        }
      }
    }

    const dim = grid.length;
    const rects = [];
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        if (grid[r][c] === 1) {
          rects.push(
            `<rect x="${c + 1}" y="${r + 1}" width="1" height="1" fill="#0F172A" />`
          );
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${
      dim + 2
    } ${dim + 2}" shape-rendering="crispEdges"><rect width="${dim + 2}" height="${
      dim + 2
    }" fill="#FFFFFF" />${rects.join('')}</svg>`;
  }
};

/**
 * Pure Dish-Accurate Inline SVG Artwork Generator
 */
function getDishIllustrationSVG(item) {
  const { id } = item;
  let body = '';

  switch (id) {
    case 'mm-1':
      body = `<defs><radialGradient id="g-mm1" cx="50%" cy="40%" r="70%"><stop offset="0%" stop-color="#5C2D20"/><stop offset="100%" stop-color="#1E0E0A"/></radialGradient></defs><rect width="320" height="180" fill="url(#g-mm1)"/><ellipse cx="160" cy="144" rx="98" ry="18" fill="#F8FAFC" opacity="0.92"/><polygon points="82,126 228,126 206,60 104,76" fill="#3B1A12"/><polygon points="104,76 206,60 228,82 82,96" fill="#632E20"/><rect x="82" y="96" width="146" height="8" fill="#F59E0B"/><rect x="82" y="112" width="146" height="6" fill="#047857" opacity="0.5"/><path d="M108,63 Q148,42 188,60" stroke="#FCD34D" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      break;
    case 'mm-2':
      body = `<rect width="320" height="180" fill="#3B2314"/><ellipse cx="160" cy="144" rx="96" ry="18" fill="#E2E8F0"/><path d="M90,118 C90,72 230,72 230,118 Z" fill="#D97706"/><path d="M92,115 Q160,128 228,115 L224,132 Q160,142 96,132 Z" fill="#FDE68A"/><path d="M102,113 Q160,124 218,113" stroke="#C2410C" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="145" y="103" width="30" height="10" rx="3" fill="#FEF08A"/>`;
      break;
    case 'mm-3':
      body = `<rect width="320" height="180" fill="#291D16"/><ellipse cx="160" cy="142" rx="92" ry="16" fill="#F1F5F9"/><path d="M82,126 C95,68 225,68 238,126 C210,114 110,114 82,126 Z" fill="#D97706"/><path d="M115,82 Q125,112 118,122 M160,74 Q160,108 160,118 M205,82 Q195,112 202,122" stroke="#92400E" stroke-width="4" fill="none"/>`;
      break;
    case 'mm-4':
      body = `<rect width="320" height="180" fill="#231512"/><polygon points="118,105 202,105 190,148 130,148" fill="#C2410C"/><path d="M106,106 C106,58 214,58 214,106 Z" fill="#451A03"/><circle cx="138" cy="82" r="5" fill="#1C0A00"/><circle cx="165" cy="74" r="6" fill="#1C0A00"/><circle cx="184" cy="88" r="5" fill="#1C0A00"/><circle cx="152" cy="94" r="4" fill="#1C0A00"/>`;
      break;
    case 'mm-5':
      body = `<rect width="320" height="180" fill="#2D1E14"/><ellipse cx="160" cy="144" rx="98" ry="17" fill="#F8FAFC"/><path d="M88,120 C88,68 232,68 232,120 Z" fill="#B45309"/><rect x="115" y="102" width="24" height="16" rx="4" fill="#EA580C"/><rect x="146" y="100" width="26" height="18" rx="4" fill="#F97316"/><rect x="178" y="103" width="24" height="15" rx="4" fill="#EA580C"/><path d="M110,118 Q160,126 210,118" stroke="#047857" stroke-width="5" fill="none"/>`;
      break;
    case 'mm-6':
      body = `<rect width="320" height="180" fill="#1E1815"/><polygon points="130,48 190,48 182,148 138,148" fill="#78350F" stroke="#E2E8F0" stroke-width="3"/><path d="M132,54 Q160,36 188,54 Z" fill="#F8FAFC"/><line x1="175" y1="24" x2="162" y2="115" stroke="#C2410C" stroke-width="5" stroke-linecap="round"/><path d="M140,85 Q160,98 180,78" stroke="#451A03" stroke-width="4" fill="none"/>`;
      break;
    case 'bm-1':
      body = `<rect width="320" height="180" fill="#062B22"/><ellipse cx="160" cy="136" rx="125" ry="28" fill="#047857"/><polygon points="62,128 242,88 256,136" fill="#D97706" stroke="#FCD34D" stroke-width="2"/><circle cx="102" cy="82" r="18" fill="#C2410C" stroke="#E2E8F0" stroke-width="3"/><circle cx="146" cy="74" r="16" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="3"/><circle cx="186" cy="72" r="15" fill="#16A34A" stroke="#E2E8F0" stroke-width="3"/>`;
      break;
    case 'bm-2':
      body = `<rect width="320" height="180" fill="#102923"/><ellipse cx="118" cy="116" rx="48" ry="26" fill="#B45309"/><ellipse cx="118" cy="108" rx="42" ry="18" fill="#C2410C"/><rect x="102" y="102" width="12" height="10" rx="2" fill="#FEF3C7"/><rect x="122" y="104" width="12" height="10" rx="2" fill="#FEF3C7"/><ellipse cx="215" cy="96" rx="42" ry="22" fill="#FDE68A" stroke="#92400E" stroke-width="2"/><ellipse cx="222" cy="126" rx="42" ry="22" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/>`;
      break;
    case 'bm-3':
      body = `<rect width="320" height="180" fill="#064E3B"/><ellipse cx="160" cy="134" rx="115" ry="26" fill="#E2E8F0"/><ellipse cx="115" cy="116" rx="30" ry="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><ellipse cx="162" cy="112" rx="30" ry="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><circle cx="212" cy="116" r="22" fill="#D97706"/><circle cx="212" cy="116" r="7" fill="#E2E8F0"/>`;
      break;
    case 'bm-4':
      body = `<rect width="320" height="180" fill="#172A24"/><path d="M100,104 C100,148 220,148 220,104 Z" fill="#9A3412"/><ellipse cx="160" cy="102" rx="62" ry="22" fill="#FDE047"/><path d="M122,98 Q160,84 198,98" stroke="#C2410C" stroke-width="5" fill="none"/><ellipse cx="160" cy="92" rx="10" ry="5" fill="#047857"/>`;
      break;
    case 'bm-5':
      body = `<rect width="320" height="180" fill="#291D14"/><ellipse cx="115" cy="114" rx="46" ry="28" fill="#F59E0B" stroke="#B45309" stroke-width="2"/><ellipse cx="165" cy="96" rx="44" ry="26" fill="#FBBF24" stroke="#B45309" stroke-width="2"/><circle cx="218" cy="122" r="26" fill="#7C2D12" stroke="#E2E8F0" stroke-width="3"/>`;
      break;
    case 'bm-6':
      body = `<rect width="320" height="180" fill="#1E1418"/><path d="M92,98 C92,148 228,148 228,98 Z" fill="#F8FAFC"/><ellipse cx="160" cy="98" rx="68" ry="20" fill="#FEF9C3"/><ellipse cx="160" cy="96" rx="44" ry="14" fill="#C2410C"/><rect x="142" y="88" width="14" height="11" rx="3" fill="#7F1D1D"/><rect x="164" y="90" width="15" height="11" rx="3" fill="#7F1D1D"/>`;
      break;
    case 'hs-1':
      body = `<rect width="320" height="180" fill="#0A3328"/><polygon points="75,134 165,134 120,66" fill="#FDE68A" stroke="#92400E" stroke-width="3"/><polygon points="155,134 245,134 200,66" fill="#FDE68A" stroke="#92400E" stroke-width="3"/><line x1="92" y1="126" x2="148" y2="126" stroke="#16A34A" stroke-width="5"/><line x1="172" y1="126" x2="228" y2="126" stroke="#FACC15" stroke-width="5"/>`;
      break;
    case 'hs-2':
      body = `<rect width="320" height="180" fill="#0F2C24"/><ellipse cx="160" cy="132" rx="115" ry="28" fill="#D97706"/><circle cx="110" cy="112" r="15" fill="#F59E0B"/><circle cx="145" cy="106" r="15" fill="#F59E0B"/><circle cx="180" cy="108" r="15" fill="#F59E0B"/><circle cx="128" cy="126" r="15" fill="#F59E0B"/><circle cx="166" cy="126" r="15" fill="#F59E0B"/><circle cx="215" cy="114" r="20" fill="#047857" stroke="#F8FAFC" stroke-width="3"/>`;
      break;
    case 'hs-3':
      body = `<rect width="320" height="180" fill="#182B26"/><ellipse cx="160" cy="134" rx="112" ry="26" fill="#E2E8F0"/><circle cx="118" cy="116" r="18" fill="#F59E0B"/><circle cx="160" cy="112" r="18" fill="#F59E0B"/><circle cx="202" cy="116" r="18" fill="#F59E0B"/><path d="M104,112 Q160,96 216,112" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M112,112 Q160,104 208,112" stroke="#9A3412" stroke-width="3" fill="none"/>`;
      break;
    case 'hs-4':
      body = `<rect width="320" height="180" fill="#2A1F14"/><rect x="76" y="76" width="76" height="62" rx="8" fill="#FACC15" stroke="#92400E" stroke-width="4"/><rect x="168" y="76" width="76" height="62" rx="8" fill="#FACC15" stroke="#92400E" stroke-width="4"/><circle cx="100" cy="98" r="4" fill="#FEF08A"/><circle cx="125" cy="112" r="4" fill="#FEF08A"/><circle cx="192" cy="100" r="4" fill="#FEF08A"/><rect x="206" y="106" width="12" height="10" rx="2" fill="#FFFFFF"/>`;
      break;
    case 'hs-5':
      body = `<rect width="320" height="180" fill="#291916"/><ellipse cx="160" cy="136" rx="110" ry="24" fill="#F1F5F9"/><polygon points="105,126 155,126 130,78" fill="#D97706"/><polygon points="165,126 215,126 190,78" fill="#D97706"/><path d="M115,114 Q160,102 205,114" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M120,118 Q160,110 200,118" stroke="#047857" stroke-width="4" fill="none"/>`;
      break;
    case 'hs-6':
    default:
      body = `<rect width="320" height="180" fill="#26171A"/><polygon points="82,134 238,134 160,64" fill="#FDE68A" stroke="#92400E" stroke-width="3"/><line x1="100" y1="114" x2="220" y2="114" stroke="#C2410C" stroke-width="6"/><line x1="94" y1="122" x2="226" y2="122" stroke="#047857" stroke-width="5"/><line x1="160" y1="46" x2="160" y2="82" stroke="#FCD34D" stroke-width="3"/>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" class="w-100 h-100 d-block rvu-svg-artwork">${body}<defs><linearGradient id="ov-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(6,36,27,0.2)"/><stop offset="100%" stop-color="rgba(6,36,27,0.5)"/></linearGradient></defs><rect width="320" height="180" fill="url(#ov-${id})"/></svg>`;
}

