/* Login context, cart reducer and PIN check. Owner: Person 1 */
/**
 * ============================================================================
 * SECTION 4: ROOT AUTH CONTEXT & LIVE-DERIVED COMPOSITE CART REDUCER
 * ============================================================================
 */
const AuthContext = createContext(null);

function useAuth() {
  return useContext(AuthContext);
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'UPDATE_VARIANT_QTY': {
      const { itemId, customLabel = '', delta } = action.payload;
      const labelKey = customLabel || 'Standard';
      const key = `${itemId}::${labelKey}`;
      const existing = state[key] || {
        key,
        itemId,
        customLabel,
        qty: 0
      };
      const nextQty = existing.qty + delta;
      const next = { ...state };
      if (nextQty <= 0) {
        delete next[key];
      } else {
        next[key] = { ...existing, qty: nextQty };
      }
      return next;
    }
    case 'REMOVE_UNAVAILABLE': {
      const { availableIdsSet } = action.payload;
      const next = {};
      Object.values(state).forEach((entry) => {
        if (availableIdsSet.has(entry.itemId)) {
          next[entry.key] = entry;
        }
      });
      return next;
    }
    case 'SET_ALL':
      return action.payload && typeof action.payload === 'object' ? action.payload : {};
    case 'CLEAR_CART':
      return {};
    default:
      return state;
  }
}

async function derivePinHash(pin, saltText) {
  const enc = new TextEncoder();
  const key = await window.crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(saltText), iterations: PIN_HASH_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPin(pin, auth) {
  if (!auth || !auth.pinHash || !auth.pinSalt) return false;
  try {
    return (await derivePinHash(String(pin || ''), auth.pinSalt)) === auth.pinHash;
  } catch {
    return false;
  }
}

