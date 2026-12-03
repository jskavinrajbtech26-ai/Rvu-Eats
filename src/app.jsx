/* App shell, routing, student portal and mount. Owner: Person 1 (student portal) */
/**
 * ============================================================================
 * SECTION 7: ROOT APPLICATION SHELL (HASH ROUTER, BROADCAST SYNC & PORTALS)
 * ============================================================================
 */
function parseHashRoute() {
  const rawHash = window.location.hash || '';
  const cleaned = rawHash.replace(/^#/, '');
  const [pathPart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');
  return {
    path: pathPart || '',
    canteen: params.get('canteen') || 'all',
    diet: params.get('diet') || 'all'
  };
}

function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });


  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-bs-theme', theme);
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);


  // Only student sessions survive a reload. Vendor sessions are never stored, so a reload
  // always asks for the Kitchen PIN again (a stored vendor session could be forged in devtools).
  const [sessionUser, setSessionUser] = useState(() => {
    const saved = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.SESSION), null);
    return saved && saved.role === 'student' && typeof saved.usn === 'string' ? saved : null;
  });

  const [minuteTick, setMinuteTick] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const id = setInterval(() => {
      const nextBucket = Math.floor(Date.now() / 60000);
      setMinuteTick((prev) => (prev !== nextBucket ? nextBucket : prev));
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const [menuItems, setMenuItems] = useState(() => {
    const saved = safeJsonParse(localStorage.getItem(STORAGE_KEYS.MENU), null);
    if (Array.isArray(saved) && saved.length > 0) {
      const ids = new Set(DEFAULT_MENU_ITEMS.map((m) => m.id));
      // Drop saved dishes with bad prices or prep times; the default version of the dish is used instead.
      const valid = (m) =>
        m && ids.has(m.id) && Number.isInteger(m.price) && m.price >= 5 && m.price <= 2000 &&
        Number.isInteger(m.prepMins) && m.prepMins >= 1 && m.prepMins <= 240 &&
        typeof m.name === 'string' && CANTEEN_META[m.canteenId];
      return mergeMenuAtomically(saved.filter(valid), DEFAULT_MENU_ITEMS);
    }
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(DEFAULT_MENU_ITEMS));
    return DEFAULT_MENU_ITEMS;
  });

  const [orders, setOrders] = useState(() => {
    const saved = safeJsonParse(localStorage.getItem(STORAGE_KEYS.ORDERS), []);
    return Array.isArray(saved) ? saved.filter(isValidOrder) : [];
  });

  const [cart, dispatchCart] = useReducer(cartReducer, undefined, () => {
    const saved = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CART), {});
    return saved && typeof saved === 'object' ? saved : {};
  });

  const [prefs, setPrefs] = useState(() => {
    const saved = safeJsonParse(localStorage.getItem(STORAGE_KEYS.PREFS), null);
    return (
      saved || {
        slotId: '',
        collectionPointId: 'quad-hub',
        comboApplied: false
      }
    );
  });

  const initialHash = useMemo(() => parseHashRoute(), []);
  const [studentView, setStudentView] = useState(() =>
    initialHash.path === '/orders' ? 'orders' : initialHash.path === '/about' ? 'about' : 'menu'
  );
  const [canteenFilter, setCanteenFilter] = useState(() =>
    ['all', 'mm-foods', 'big-mingos', 'haris-sandwich'].includes(initialHash.canteen)
      ? initialHash.canteen
      : 'all'
  );
  const [dietFilter, setDietFilter] = useState(() =>
    ['all', 'veg', 'nonveg'].includes(initialHash.diet) ? initialHash.diet : 'all'
  );
  const [under100Only, setUnder100Only] = useState(false);
  const [refine, setRefine] = useState(DEFAULT_REFINE);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [sortOrder, setSortOrder] = useState('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [checkoutNameInput, setCheckoutNameInput] = useState('');
  const [checkoutUsnInput, setCheckoutUsnInput] = useState('');
  const [checkoutNoteInput, setCheckoutNoteInput] = useState('');
  const [checkoutLocationInput, setCheckoutLocationInput] = useState('');
  const [locationTouched, setLocationTouched] = useState(false);
  const [checkoutTouched, setCheckoutTouched] = useState({ name: false, usn: false });

  const [customizingItem, setCustomizingItem] = useState(null);
  const [selectedCustomIdx, setSelectedCustomIdx] = useState(0);
  const [enlargedQrOrder, setEnlargedQrOrder] = useState(null);

  const [upiSession, setUpiSession] = useState(null);
  const [upiSecondsLeft, setUpiSecondsLeft] = useState(180);

  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [isResetOrdersModalOpen, setIsResetOrdersModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  useEffect(() => {
    if (!isResetOrdersModalOpen) setResetConfirmText('');
  }, [isResetOrdersModalOpen]);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [lookupTokenInput, setLookupTokenInput] = useState('');
  const [lookupUsnInput, setLookupUsnInput] = useState('');
  const [retrievedTokens, setRetrievedTokens] = useState([]);
  const [printToken, setPrintToken] = useState(null);

  const [vendorSoundEnabled, setVendorSoundEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VENDOR_SOUND);
    return saved === null ? true : saved === 'true';
  });
  const [newlyArrivedTokens, setNewlyArrivedTokens] = useState(() => new Set());
  const vendorSoundRef = useRef(vendorSoundEnabled);
  useEffect(() => {
    vendorSoundRef.current = vendorSoundEnabled;
    localStorage.setItem(STORAGE_KEYS.VENDOR_SOUND, String(vendorSoundEnabled));
  }, [vendorSoundEnabled]);

  // Lets the cross-tab sync handler know whether this tab is the Kitchen terminal.
  const sessionRoleRef = useRef(null);
  useEffect(() => {
    sessionRoleRef.current = sessionUser?.role || null;
  }, [sessionUser]);

  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  const showToast = useCallback((message) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const drawerTrapRef = useFocusTrap(
    isDrawerOpen,
    useCallback(() => setIsDrawerOpen(false), [])
  );
  const customModalTrapRef = useFocusTrap(
    Boolean(customizingItem),
    useCallback(() => setCustomizingItem(null), [])
  );
  const enlargeQrTrapRef = useFocusTrap(
    Boolean(enlargedQrOrder),
    useCallback(() => setEnlargedQrOrder(null), [])
  );
  const signOutTrapRef = useFocusTrap(
    isSignOutModalOpen,
    useCallback(() => setIsSignOutModalOpen(false), [])
  );
  const resetOrdersTrapRef = useFocusTrap(
    isResetOrdersModalOpen,
    useCallback(() => setIsResetOrdersModalOpen(false), [])
  );

  const menuGridRef = useRef(null);

  const isAnyOverlayOpen = Boolean(
    isDrawerOpen ||
    customizingItem ||
    enlargedQrOrder ||
    upiSession ||
    isSignOutModalOpen ||
    isResetOrdersModalOpen
  );
  useSmoothScrollController(isAnyOverlayOpen);

  const menuRevealKey = `${studentView}|${canteenFilter}|${dietFilter}|${under100Only}|${inStockOnly}|${sortOrder}|${debouncedSearchQuery}`;
  useStaggeredMenuReveal(menuGridRef, menuRevealKey);

  const broadcastRef = useRef(null);
  const isApplyingHashRef = useRef(false);
  // Synchronous guard: stops a double-click on "Confirm payment" from creating two orders.
  const upiConfirmLockRef = useRef(false);

  useEffect(() => {
    if (isApplyingHashRef.current) return;
    if (!sessionUser) {
      if (window.location.hash && window.location.hash !== '#/') {
        window.history.replaceState(null, '', '#/');
      }
      return;
    }

    let nextHash = '';
    if (sessionUser.role === 'vendor') {
      nextHash = '#/vendor';
    } else if (studentView === 'orders') {
      nextHash = '#/orders';
    } else if (studentView === 'about') {
      nextHash = '#/about';
    } else {
      const params = new URLSearchParams();
      if (canteenFilter !== 'all') params.set('canteen', canteenFilter);
      if (dietFilter !== 'all') params.set('diet', dietFilter);
      const qs = params.toString();
      nextHash = qs ? `#/student?${qs}` : '#/student';
    }

    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  }, [sessionUser, studentView, canteenFilter, dietFilter]);

  useEffect(() => {
    const handleRoutePop = () => {
      if (
        isDrawerOpen ||
        customizingItem ||
        enlargedQrOrder ||
        isSignOutModalOpen ||
        isResetOrdersModalOpen
      ) {
        setIsDrawerOpen(false);
        setCustomizingItem(null);
        setEnlargedQrOrder(null);
        setIsSignOutModalOpen(false);
        setIsResetOrdersModalOpen(false);
        return;
      }

      const parsed = parseHashRoute();
      isApplyingHashRef.current = true;
      if (parsed.path === '/orders') {
        setStudentView('orders');
      } else if (parsed.path === '/about') {
        setStudentView('about');
      } else if (parsed.path === '/student') {
        setStudentView('menu');
        if (['all', 'mm-foods', 'big-mingos', 'haris-sandwich'].includes(parsed.canteen)) {
          setCanteenFilter(parsed.canteen);
        }
        if (['all', 'veg', 'nonveg'].includes(parsed.diet)) {
          setDietFilter(parsed.diet);
        }
      }
      setTimeout(() => {
        isApplyingHashRef.current = false;
      }, 0);
    };

    window.addEventListener('popstate', handleRoutePop);
    return () => window.removeEventListener('popstate', handleRoutePop);
  }, [
    isDrawerOpen,
    customizingItem,
    enlargedQrOrder,
    isSignOutModalOpen,
    isResetOrdersModalOpen
  ]);

  const postSyncMessage = useCallback((type, payload) => {
    try {
      broadcastRef.current?.postMessage({ type, payload });
    } catch {
      // Ignore if channel closed
    }
  }, []);

  const persistMenuItems = useCallback(
    (nextMenu) => {
      setMenuItems((prev) => {
        const merged = mergeMenuAtomically(prev, nextMenu);
        localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(merged));
        postSyncMessage('MENU_SYNC', merged);
        return merged;
      });
    },
    [postSyncMessage]
  );

  const persistOrders = useCallback(
    (nextOrders, options = { isReset: false, newToken: null }) => {
      if (options.isReset) {
        setOrders([]);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
        postSyncMessage('ORDERS_RESET', []);
        return;
      }
      setOrders((prev) => {
        const merged = mergeOrdersAtomically(prev, nextOrders);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(merged));
        postSyncMessage('ORDERS_SYNC', {
          orders: merged,
          newToken: options.newToken || null
        });
        return merged;
      });
    },
    [postSyncMessage]
  );

  // Presenter shortcut (Alt+Shift+T): sets a fake IST time on this device. Blank = real time.
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.altKey && e.shiftKey && e.code === 'KeyT')) return;
      if (sessionUser?.role !== 'vendor') return; // presenter shortcut is for the Kitchen terminal only
      e.preventDefault();
      const input = window.prompt('Demo clock (IST, HH:MM). Leave blank for real time:', '');
      if (input === null) return;
      const text = input.trim();
      if (text === '') {
        localStorage.removeItem(STORAGE_KEYS.DEMO_CLOCK);
        showToast('Demo clock off: showing real IST time.');
        return;
      }
      const m = text.match(/^(\d{1,2}):(\d{2})$/);
      const target = m && +m[1] < 24 && +m[2] < 60
        ? Date.parse(`${new Date(Date.now() + 19800000).toISOString().slice(0, 10)}T${m[1].padStart(2, '0')}:${m[2]}:00Z`) - 19800000
        : NaN;
      if (Number.isNaN(target)) {
        showToast('Use HH:MM, for example 10:40.');
        return;
      }
      localStorage.setItem(STORAGE_KEYS.DEMO_CLOCK, String(target - Date.now()));
      showToast(`Demo clock set to ${text} IST.`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showToast, sessionUser]);

  const printPass = (token) => {
    setPrintToken(token);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintToken(null), 300);
    }, 50);
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (sessionUser?.role === 'student') {
      sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionUser));
      setCheckoutNameInput(sessionUser.name);
      setCheckoutUsnInput(sessionUser.usn);
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }, [sessionUser]);

  useEffect(() => {
    const handleNewOrderArrival = (newToken) => {
      if (!newToken) return;
      if (sessionRoleRef.current !== 'vendor') return; // students must not hear the kitchen chime
      if (vendorSoundRef.current) {
        playKitchenKotChime();
      }
      setNewlyArrivedTokens((prev) => {
        const next = new Set(prev);
        next.add(newToken);
        return next;
      });
      setTimeout(() => {
        setNewlyArrivedTokens((prev) => {
          const next = new Set(prev);
          next.delete(newToken);
          return next;
        });
      }, 9000);
    };

    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      broadcastRef.current = channel;
      channel.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'MENU_SYNC' && Array.isArray(payload)) {
          setMenuItems((prev) => mergeMenuAtomically(prev, payload));
          showToast('Menu stock & prices synced across tabs.');
        } else if (type === 'ORDERS_SYNC' && payload?.orders) {
          setOrders((prev) => mergeOrdersAtomically(prev, payload.orders));
          if (payload.newToken) {
            handleNewOrderArrival(payload.newToken);
            if (sessionRoleRef.current === 'vendor') showToast(`New Order #${payload.newToken} received!`);
          } else {
            showToast('Live order queue synced across tabs.');
          }
        } else if (type === 'ORDERS_RESET') {
          setOrders([]);
          showToast('All local orders reset to 0 across tabs.');
        }
      };
    }

    const handleStorageSync = (e) => {
      if (!e.key) return;
      if (e.key === STORAGE_KEYS.MENU) {
        const updatedMenu = safeJsonParse(e.newValue, null);
        if (Array.isArray(updatedMenu) && updatedMenu.length > 0) {
          setMenuItems((prev) => mergeMenuAtomically(prev, updatedMenu));
        }
      } else if (e.key === STORAGE_KEYS.ORDERS) {
        const updatedOrders = safeJsonParse(e.newValue, []);
        if (Array.isArray(updatedOrders)) {
          if (updatedOrders.length === 0) {
            setOrders([]);
          } else {
            setOrders((prev) => {
              const prevTokens = new Set(prev.map((o) => o.token));
              const brandNew = updatedOrders.find((o) => !prevTokens.has(o.token));
              if (brandNew) handleNewOrderArrival(brandNew.token);
              return mergeOrdersAtomically(prev, updatedOrders);
            });
          }
        }
      } else if (e.key === STORAGE_KEYS.CART) {
        const updatedCart = safeJsonParse(e.newValue, {});
        dispatchCart({ type: 'SET_ALL', payload: updatedCart });
      } else if (e.key === STORAGE_KEYS.PREFS) {
        const updatedPrefs = safeJsonParse(e.newValue, null);
        if (updatedPrefs) setPrefs(updatedPrefs);
      } else if (e.key === STORAGE_KEYS.THEME) {
        if (e.newValue === 'dark' || e.newValue === 'light') {
          setTheme(e.newValue);
        }
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      broadcastRef.current?.close();
    };
  }, [showToast]);

  useEffect(() => {
    if (!upiSession || upiSession.status !== 'PAYMENT_PENDING') return;
    const timer = setInterval(() => {
      const rem = Math.max(0, Math.floor((upiSession.expiresAt - Date.now()) / 1000));
      setUpiSecondsLeft(rem);
      if (rem === 0) {
        setUpiSession((prev) =>
          prev
            ? {
                ...prev,
                status: 'PAYMENT_FAILED',
                failReason: 'UPI collect session expired after 3 minutes. No ticket was sent.'
              }
            : null
        );
      }
    }, 500);
    return () => clearInterval(timer);
  }, [upiSession]);

  const authContextValue = useMemo(
    () => ({
      sessionUser,
      loginStudent: ({ name, usn, email }) => {
        setStudentView('menu');
        setSessionUser({ role: 'student', name, usn, email });
        showToast(`Welcome to RVU Eats, ${name} (${usn})!`);
      },
      loginVendor: (canteenScope) => {
        const label =
          canteenScope === 'all-admin'
            ? 'Campus Dining Supervisor (All 3)'
            : CANTEEN_META[canteenScope].name;
        setSessionUser({ role: 'vendor', canteenScope, label });
        showToast(`Vendor Terminal opened: ${label}`);
      },
      logout: () => {
        setSessionUser(null);
        setIsSignOutModalOpen(false);
        setIsDrawerOpen(false);
        setUpiSession(null);
        setEnlargedQrOrder(null);
        setCheckoutTouched({ name: false, usn: false });
        setRetrievedTokens([]);
        showToast('Signed out & locked session safely.');
      }
    }),
    [sessionUser, showToast]
  );

  const operatingState = useMemo(() => {
    void minuteTick;
    return ISTEngine.getCampusOperatingState(ISTEngine.getNowIST());
  }, [minuteTick]);

  const campusCombo = useMemo(() => {
    const sandwich = menuItems.find((m) => m.id === CAMPUS_COMBO_CONFIG.sandwichId);
    const pastry = menuItems.find((m) => m.id === CAMPUS_COMBO_CONFIG.pastryId);
    // No hardcoded price fallbacks: if either item is missing the combo is treated as unavailable
    const originalPrice = (sandwich?.price ?? 0) + (pastry?.price ?? 0);
    const concession = sandwich && pastry ? CAMPUS_COMBO_CONFIG.concession : 0;
    const finalPrice = Math.max(0, originalPrice - concession);
    const isAvailable = Boolean(sandwich?.available && pastry?.available);
    return { sandwich, pastry, originalPrice, concession, finalPrice, isAvailable };
  }, [menuItems]);

  const { availableCartLines, unavailableCartLines } = useMemo(() => {
    const avail = [];
    const unavail = [];

    Object.values(cart).forEach((entry) => {
      if (!entry || entry.qty <= 0) return;
      const dish = menuItems.find((m) => m.id === entry.itemId);
      if (!dish) return;

      const customExtraPrice = entry.customLabel
        ? dish.customizations?.find((c) => c.label === entry.customLabel)?.price || 0
        : 0;
      const unitPrice = dish.price + customExtraPrice;
      const hydrated = {
        ...entry,
        dish,
        customExtraPrice,
        unitPrice,
        lineTotal: unitPrice * entry.qty
      };

      if (dish.available) {
        avail.push(hydrated);
      } else {
        unavail.push(hydrated);
      }
    });

    return { availableCartLines: avail, unavailableCartLines: unavail };
  }, [cart, menuItems]);

  const maxCartPrepMins = useMemo(() => {
    if (availableCartLines.length === 0) return 5;
    return Math.max(...availableCartLines.map((l) => l.dish.prepMins));
  }, [availableCartLines]);

  const evaluatedSlots = useMemo(
    () =>
      ISTEngine.evaluateAvailableSlots(
        availableCartLines,
        orders,
        operatingState,
        maxCartPrepMins
      ),
    [availableCartLines, orders, operatingState, maxCartPrepMins]
  );

  const canonicalBill = useMemo(() => {
    const itemCount = availableCartLines.reduce((sum, l) => sum + l.qty, 0);
    const subtotal = availableCartLines.reduce((sum, l) => sum + l.lineTotal, 0);
    const canteenIds = [...new Set(availableCartLines.map((l) => l.dish.canteenId))];

    const selectedSlot =
      evaluatedSlots.find((s) => s.id === prefs.slotId && s.available) ||
      evaluatedSlots.find((s) => s.available) ||
      evaluatedSlots[0];

    let point =
      COLLECTION_POINTS.find((p) => p.id === prefs.collectionPointId) || COLLECTION_POINTS[0];
    if (point.batchOnly && (!selectedSlot || !selectedSlot.isBatchDropSlot)) {
      point = COLLECTION_POINTS[0];
    }

    const hasSandwich = availableCartLines.some((l) => l.itemId === CAMPUS_COMBO_CONFIG.sandwichId);
    const hasPastry = availableCartLines.some((l) => l.itemId === CAMPUS_COMBO_CONFIG.pastryId);
    const discount = prefs.comboApplied && hasSandwich && hasPastry ? campusCombo.concession : 0;
    const fee = itemCount > 0 ? point.fee : 0;
    const total = Math.max(0, subtotal + fee - discount);

    return { itemCount, subtotal, fee, discount, total, selectedSlot, point, canteenIds };
  }, [availableCartLines, evaluatedSlots, prefs, campusCombo.concession]);

  const checkoutNameError = useMemo(
    () => RVU_VALIDATION_CONFIG.validateFullName(checkoutNameInput),
    [checkoutNameInput]
  );
  const checkoutUsnError = useMemo(
    () => RVU_VALIDATION_CONFIG.validateUsn(checkoutUsnInput),
    [checkoutUsnInput]
  );
  const checkoutLocationError = useMemo(
    () =>
      canonicalBill.point.isDelivery
        ? RVU_VALIDATION_CONFIG.validateDeliveryLocation(checkoutLocationInput)
        : '',
    [canonicalBill.point, checkoutLocationInput]
  );
  const isStep2FormValid = !checkoutNameError && !checkoutUsnError && !checkoutLocationError;

  const studentScopedOrders = useMemo(() => {
    if (sessionUser?.role !== 'student') return [];
    const retrievedSet = new Set(retrievedTokens);
    return orders.filter(
      (o) => o.studentUsn === sessionUser.usn || retrievedSet.has(o.token)
    );
  }, [orders, sessionUser, retrievedTokens]);

  const studentActiveOrders = useMemo(
    () =>
      studentScopedOrders.filter(
        (o) => !['Completed', 'Cancelled', 'Rejected'].includes(o.overallStatus)
      ),
    [studentScopedOrders]
  );

  const prevStatusSnapshotRef = useRef(null);
  useEffect(() => {
    if (sessionUser?.role !== 'student') {
      prevStatusSnapshotRef.current = null;
      return;
    }
    const snapshot = {};
    studentScopedOrders.forEach((o) => {
      snapshot[o.token] = o.overallStatus;
      (o.tickets || []).forEach((tk) => {
        snapshot[`${o.token}:${tk.canteenId}`] = tk.status;
      });
    });
    const prev = prevStatusSnapshotRef.current;
    prevStatusSnapshotRef.current = snapshot;
    if (!prev) return;

    studentScopedOrders.forEach((o) => {
      if (o.overallStatus === 'Ready' && prev[o.token] && prev[o.token] !== 'Ready') {
        showToast(`Order #${o.token} is READY${o.isDelivery ? ' for delivery' : ' for pickup'}!`);
        playOrderReadyChime();
        showBrowserNotification(
          'RVU Eats: Order ready',
          `#${o.token} is ready${o.isDelivery ? ' for delivery' : ` at ${o.collectionPointName}`}.`
        );
      }
      (o.tickets || []).forEach((tk) => {
        const before = prev[`${o.token}:${tk.canteenId}`];
        if (tk.status === 'Rejected' && before && before !== 'Rejected') {
          showToast(`${tk.canteenName} could not prepare part of #${o.token} (${tk.rejectReason || 'rejected'}).`);
          showBrowserNotification(
            'RVU Eats: Order update',
            `${tk.canteenName} rejected part of #${o.token}.`
          );
        }
      });
    });
  }, [studentScopedOrders, sessionUser, showToast]);

  const filteredSections = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase();
    return Object.values(CANTEEN_META)
      .filter((c) => canteenFilter === 'all' || c.id === canteenFilter)
      .map((canteen) => {
        let items = menuItems.filter((item) => {
          if (item.canteenId !== canteen.id) return false;
          if (inStockOnly && !item.available) return false;
          if (dietFilter !== 'all' && item.diet !== dietFilter) return false;
          if (under100Only && item.price >= 100) return false;
          if (refine.categories.length > 0 && !refine.categories.includes(item.category)) return false;
          if (!PRICE_BANDS[refine.priceBand](item.price)) return false;
          if (refine.maxPrep > 0 && item.prepMins > refine.maxPrep) return false;
          if (q) {
            const hay = `${item.name} ${item.desc} ${canteen.name} ${(item.allergens || []).join(' ')}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        if (sortOrder === 'prep-asc') items = [...items].sort((a, b) => a.prepMins - b.prepMins);
        else if (sortOrder === 'price-asc') items = [...items].sort((a, b) => a.price - b.price);
        else if (sortOrder === 'price-desc') items = [...items].sort((a, b) => b.price - a.price);

        return { canteen, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [
    menuItems,
    canteenFilter,
    inStockOnly,
    dietFilter,
    under100Only,
    debouncedSearchQuery,
    sortOrder,
    refine
  ]);

  const handleUpdateVariantQty = useCallback(
    (itemId, customLabel, delta) => {
      const dish = menuItems.find((m) => m.id === itemId);
      if (!dish) return;
      if (delta > 0 && !dish.available) {
        showToast(`${dish.name} is currently Sold Out.`);
        return;
      }
      dispatchCart({
        type: 'UPDATE_VARIANT_QTY',
        payload: { itemId, customLabel, delta }
      });
    },
    [menuItems, showToast]
  );

  const handleOpenCustomize = useCallback((item) => {
    setCustomizingItem(item);
    setSelectedCustomIdx(0);
  }, []);

  const handleRemoveUnavailableCartItems = () => {
    const availableIdsSet = new Set(
      menuItems.filter((m) => m.available).map((m) => m.id)
    );
    dispatchCart({ type: 'REMOVE_UNAVAILABLE', payload: { availableIdsSet } });
    showToast('Removed sold-out items from your tray.');
  };

  const handleAddCampusCombo = () => {
    if (!campusCombo.isAvailable) {
      showToast('One of the combo items is currently marked Sold Out.');
      return;
    }
    handleUpdateVariantQty(CAMPUS_COMBO_CONFIG.sandwichId, '', 1);
    handleUpdateVariantQty(CAMPUS_COMBO_CONFIG.pastryId, '', 1);
    setPrefs((p) => ({ ...p, comboApplied: true }));
    setCheckoutStep(1);
    setIsDrawerOpen(true);
    showToast(`Campus Combo added! ₹${campusCombo.concession} student concession applied.`);
  };

  const handleConfirmCustomize = () => {
    if (!customizingItem) return;
    const options = [
      { label: 'Standard Preparation', price: 0 },
      ...(customizingItem.customizations || [])
    ];
    const chosen = options[selectedCustomIdx] || options[0];
    const customLabel = selectedCustomIdx === 0 ? '' : chosen.label;
    handleUpdateVariantQty(customizingItem.id, customLabel, 1);
    showToast(
      `Added ${customizingItem.name}${customLabel ? ` (${customLabel})` : ''} to tray.`
    );
    setCustomizingItem(null);
  };

  const allocateSequentialOrderToken = () => {
    const istNow = ISTEngine.getNowIST();
    const yy = String(istNow.getFullYear()).slice(-2);
    const mm = String(istNow.getMonth() + 1).padStart(2, '0');
    const dd = String(istNow.getDate()).padStart(2, '0');
    const datePrefix = `${yy}${mm}${dd}`;

    const storedSeq = safeJsonParse(localStorage.getItem(STORAGE_KEYS.SEQ), {
      dateKey: datePrefix,
      seq: 0
    });
    const currentCount = storedSeq.dateKey === datePrefix ? Number(storedSeq.seq) || 0 : 0;
    const nextCount = currentCount + 1;

    localStorage.setItem(
      STORAGE_KEYS.SEQ,
      JSON.stringify({ dateKey: datePrefix, seq: nextCount })
    );
    return `RVU-${datePrefix}-${String(nextCount).padStart(3, '0')}-${randomTokenSuffix()}`;
  };

  const handleInitiateUpiCheckout = () => {
    if (unavailableCartLines.length > 0) {
      showToast('Please remove sold-out items from your tray before proceeding.');
      return;
    }
    setCheckoutTouched({ name: true, usn: true });
    setLocationTouched(true);
    if (!isStep2FormValid) {
      showToast('Please fix the highlighted fields before paying.');
      return;
    }
    const cleanName = checkoutNameInput.trim();
    const cleanUsn = checkoutUsnInput.trim().toUpperCase();
    const orderId = allocateSequentialOrderToken();
    const upiUri = `upi://pay?pa=demo-only@invalid&pn=RVU%20Eats&am=${canonicalBill.total}&tn=${orderId}&cu=INR`;

    setIsDrawerOpen(false);
    setUpiSecondsLeft(180);
    upiConfirmLockRef.current = false;
    setUpiSession({
      orderId,
      upiUri,
      expiresAt: Date.now() + 180 * 1000,
      status: 'PAYMENT_PENDING',
      failReason: '',
      studentName: cleanName,
      studentUsn: cleanUsn,
      note: checkoutNoteInput.trim(),
      slotId: canonicalBill.selectedSlot.id,
      slotLabel: canonicalBill.selectedSlot.label,
      effectiveSlotLabel: canonicalBill.selectedSlot.effectiveLabel,
      collectionPoint: canonicalBill.point,
      isDelivery: canonicalBill.point.isDelivery === true,
      deliveryLocation: canonicalBill.point.isDelivery ? checkoutLocationInput.trim() : '',
      fee: canonicalBill.fee,
      total: canonicalBill.total,
      linesSnapshot: availableCartLines
    });
  };

  const handleConfirmUpiPayment = () => {
    if (!upiSession || upiSession.status !== 'PAYMENT_PENDING') return;
    if (upiConfirmLockRef.current) return;
    upiConfirmLockRef.current = true;
    setUpiSession((prev) => (prev ? { ...prev, status: 'PAYMENT_VERIFIED' } : null));

    const tickets = [];
    const maxPrepOverall = Math.max(...upiSession.linesSnapshot.map((l) => l.dish.prepMins));
    const nowMs = Date.now();
    const istNow = ISTEngine.getNowIST();

    Object.values(CANTEEN_META).forEach((canteen) => {
      const cLines = upiSession.linesSnapshot.filter((l) => l.dish.canteenId === canteen.id);
      if (cLines.length > 0) {
        const canteenMaxPrep = Math.max(...cLines.map((l) => l.dish.prepMins));
        const holdOffsetMins = Math.max(0, maxPrepOverall - canteenMaxPrep);
        tickets.push({
          canteenId: canteen.id,
          canteenName: canteen.name,
          windowLabel: canteen.windowLabel,
          status: 'Accepted',
          updatedAtMs: nowMs,
          holdOffsetMins,
          etaReadyAt: null,
          rejectReason: '',
          items: cLines.map((l) => ({
            id: l.itemId,
            name: l.dish.name,
            qty: l.qty,
            unitPrice: l.unitPrice,
            customLabel: l.customLabel,
            prepMins: l.dish.prepMins
          }))
        });
      }
    });

    const sig = QRGenerator.computeSignatureHash(
      `${upiSession.orderId}|${upiSession.studentUsn}|${upiSession.total}`
    );
    const signedQrPayload = `RVU|${upiSession.orderId}|${upiSession.studentUsn}|${sig}`;

    const newOrder = {
      token: upiSession.orderId,
      signature: sig,
      signedQrPayload,
      createdAt: new Date(nowMs).toISOString(),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      createdAtIST: istNow.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
      studentName: upiSession.studentName,
      studentUsn: upiSession.studentUsn,
      note: upiSession.note,
      slotId: upiSession.slotId,
      slotLabel: upiSession.slotLabel,
      effectiveSlotLabel: upiSession.effectiveSlotLabel,
      collectionPointId: upiSession.collectionPoint.id,
      collectionPointName: upiSession.collectionPoint.name,
      isDelivery: upiSession.isDelivery === true,
      deliveryLocation: upiSession.deliveryLocation || '',
      collectionFee: upiSession.fee || 0,
      isMultiCanteen: tickets.length > 1,
      hubConsolidated: false,
      total: upiSession.total,
      overallStatus: 'Accepted',
      refundInfo: '',
      tickets
    };

    persistOrders([newOrder, ...orders], { newToken: newOrder.token });
    dispatchCart({ type: 'CLEAR_CART' });
    setPrefs((p) => ({ ...p, comboApplied: false }));
    setUpiSession(null);
    setCheckoutStep(1);
    setStudentView('orders');
    showToast(`Order #${newOrder.token} confirmed & synced to Vendor Kitchen!`);
  };

  const handleConfirmResetOrdersToZero = () => {
    if (sessionUser?.role !== 'vendor') return;
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    persistOrders([], { isReset: true });
    localStorage.setItem(STORAGE_KEYS.SEQ, JSON.stringify({ dateKey: '', seq: 0 }));
    setRetrievedTokens([]);
    setIsResetOrdersModalOpen(false);
    showToast('All local orders deleted & daily counter reset to 0.');
  };

  const handleCancelStudentOrder = (token) => {
    const nowMs = Date.now();
    const nextOrders = orders.map((order) => {
      if (order.token !== token || !order.tickets.every((t) => t.status === 'Accepted')) {
        return order;
      }
      return {
        ...order,
        updatedAtMs: nowMs,
        overallStatus: 'Cancelled',
        refundInfo: `Refund of ₹${order.total} marked pending. The counter processes it manually (no automatic refund yet).`,
        tickets: order.tickets.map((t) => ({ ...t, status: 'Cancelled', updatedAtMs: nowMs }))
      };
    });
    persistOrders(nextOrders);
    showToast(`Order #${token} cancelled. Refund marked pending.`);
  };

  const handleReorderPastOrder = (ord) => {
    let added = 0;
    let skipped = 0;
    ord.tickets.forEach((t) => {
      t.items.forEach((it) => {
        const liveDish = menuItems.find((m) => m.id === it.id);
        if (liveDish && liveDish.available) {
          handleUpdateVariantQty(it.id, it.customLabel || '', it.qty);
          added += it.qty;
        } else {
          skipped += it.qty;
        }
      });
    });
    if (added === 0) {
      showToast('All items from that order are currently sold out.');
      return;
    }
    setStudentView('menu');
    setCheckoutStep(1);
    setIsDrawerOpen(true);
    showToast(
      skipped > 0
        ? `Added ${added} available item(s); skipped ${skipped} sold-out item(s).`
        : `Re-added ${added} item(s) from #${ord.token} to your tray.`
    );
  };

  const handleRetrievePassByLookup = (e) => {
    e.preventDefault();
    const tok = lookupTokenInput.trim().toUpperCase();
    const usn = lookupUsnInput.trim().toUpperCase();
    if (!tok || !usn) {
      showToast('Enter both an Order Token and matching RVU USN.');
      return;
    }
    const found = orders.find(
      (o) => o.token.toUpperCase() === tok && o.studentUsn.toUpperCase() === usn
    );
    if (!found) {
      showToast('No pass matched that Order Token + USN combination.');
      return;
    }
    setRetrievedTokens((prev) => [...new Set([...prev, found.token])]);
    setLookupTokenInput('');
    setLookupUsnInput('');
    showToast(`Retrieved Boarding Pass #${found.token} (${found.studentUsn}).`);
  };

  return (
    <AuthContext.Provider value={authContextValue}>

      {/* Accessible Toast Live Region */}
      <div
        className={`toast-container position-fixed bottom-0 start-50 translate-middle-x p-3${
          sessionUser?.role === 'student' ? ' rvu-toast-lift' : ''
        }`}
        style={{ zIndex: 1090 }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast show align-items-center rvu-bg-emerald border border-2 rvu-border-saffron shadow-lg mb-2"
            role="status"
            aria-live="polite"
          >
            <div className="d-flex">
              <div className="toast-body fw-semibold small text-center w-100">{t.message}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ====================================================================
          ROOT AUTH GATE: UNLOGGED USERS SEE ONLY CAMPUS ACCESS GATEWAY
          ==================================================================== */}
      {!sessionUser ? (
        <CampusAccessGateway
          theme={theme}
          setTheme={setTheme}
        />
      ) : sessionUser.role === 'vendor' ? (
        /* ==================================================================
            AUTHENTICATED VENDOR PORTAL (#/vendor)
            ================================================================== */
        <VendorTerminal
          theme={theme}
          setTheme={setTheme}
          menuItems={menuItems}
          orders={orders}
          newlyArrivedTokens={newlyArrivedTokens}
          vendorSoundEnabled={vendorSoundEnabled}
          onToggleVendorSound={() => setVendorSoundEnabled((v) => !v)}
          onPersistMenu={persistMenuItems}
          onPersistOrders={persistOrders}
          onOpenResetModal={() => setIsResetOrdersModalOpen(true)}
          onOpenSignOutModal={() => setIsSignOutModalOpen(true)}
          showToast={showToast}
        />
      ) : (
        /* ==================================================================
            AUTHENTICATED STUDENT PORTAL (#/student & #/orders)
            ================================================================== */
        <div className="rvu-app-shell d-flex flex-column">
          <nav className="navbar rvu-navbar sticky-top border-bottom shadow-sm py-2">
            <div className="container-xl d-flex align-items-center justify-content-between gap-2">
              <button
                type="button"
                onClick={() => setStudentView('menu')}
                className="btn btn-link text-decoration-none p-0 d-flex align-items-center gap-3 text-start"
              >
                <div
                  className="rounded-3 rvu-bg-emerald border border-2 rvu-border-saffron d-flex align-items-center justify-content-center"
                  style={{ width: 40, height: 40 }}
                >
                  <Utensils size={18} />
                </div>
                <div>
                  <span
                    className="fw-bolder fs-5 d-block lh-1"
                    style={{ color: 'var(--bs-body-color)' }}
                  >
                    RVU <span className="rvu-text-coral">Eats</span>
                  </span>
                  <small className="text-body-secondary d-none d-sm-block" style={{ fontSize: 11 }}>
                    {sessionUser.name}
                  </small>
                </div>
              </button>

              <ul className="nav nav-pills rvu-pill-tabs mb-0 d-none d-md-flex">
                <li className="nav-item">
                  <button
                    type="button"
                    onClick={() => setStudentView('menu')}
                    className={`nav-link mb-0 ${studentView === 'menu' ? 'active' : ''}`}
                  >
                    Order Food
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    onClick={() => setStudentView('orders')}
                    className={`nav-link mb-0 d-flex align-items-center gap-2 ${
                      studentView === 'orders' ? 'active' : ''
                    }`}
                  >
                    <span>Active Orders &amp; Passes</span>
                    <span
                      className={`badge rounded-pill ${
                        studentActiveOrders.length > 0 ? 'rvu-bg-saffron' : 'text-bg-secondary'
                      }`}
                    >
                      {studentActiveOrders.length}
                    </span>
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    onClick={() => setStudentView('about')}
                    className={`nav-link mb-0 ${studentView === 'about' ? 'active' : ''}`}
                  >
                    About
                  </button>
                </li>
              </ul>

              <div className="d-flex align-items-center gap-2">
                <a
                  href={`${window.location.href.split('#')[0]}#/vendor`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-outline-warning fw-bold d-none d-lg-inline-flex align-items-center gap-1"
                >
                  <span>Vendor Login</span>
                  <ExternalLink size={12} />
                </a>

                
                <button
                  type="button"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  aria-label="Toggle Light and Dark Theme"
                  className="btn btn-sm btn-outline-secondary rounded-3"
                >
                  {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep(1);
                    setIsDrawerOpen(true);
                  }}
                  className="btn btn-sm rvu-btn-coral rounded-3 d-none d-md-inline-flex align-items-center gap-2 px-3 py-2"
                >
                  <ShoppingBag size={15} />
                  <span>Tray</span>
                  <span className="badge bg-white text-dark rounded-pill">
                    {canonicalBill.itemCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSignOutModalOpen(true)}
                  className="btn btn-sm btn-outline-danger rounded-3 fw-bold d-inline-flex align-items-center gap-1"
                >
                  <LogOut size={14} />
                  <span className="d-none d-sm-inline">Sign Out</span>
                </button>
              </div>
            </div>
          </nav>

          {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
          <nav
            aria-label="Mobile Student Navigation"
            className="d-md-none fixed-bottom border-top pt-2 px-2 rvu-navbar rvu-mobile-bottom-nav shadow-lg"
          >
            <div className="row g-2">
              <div className="col-3">
                <button
                  type="button"
                  onClick={() => setStudentView('menu')}
                  className={`btn btn-sm w-100 fw-bold py-2 d-flex flex-column align-items-center gap-1 ${
                    studentView === 'menu' ? 'rvu-btn-emerald' : 'btn-outline-secondary'
                  }`}
                >
                  <Utensils size={15} />
                  <span style={{ fontSize: 11 }}>Order Food</span>
                </button>
              </div>
              <div className="col-3">
                <button
                  type="button"
                  onClick={() => setStudentView('orders')}
                  className={`btn btn-sm w-100 fw-bold py-2 d-flex flex-column align-items-center gap-1 ${
                    studentView === 'orders' ? 'rvu-btn-emerald' : 'btn-outline-secondary'
                  }`}
                >
                  <Ticket size={15} />
                  <span style={{ fontSize: 11 }}>
                    Passes ({studentActiveOrders.length})
                  </span>
                </button>
              </div>
              <div className="col-3">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep(1);
                    setIsDrawerOpen(true);
                  }}
                  className="btn btn-sm rvu-btn-coral w-100 fw-bold py-2 d-flex flex-column align-items-center gap-1"
                >
                  <ShoppingBag size={15} />
                  <span style={{ fontSize: 11 }}>
                    Tray ({canonicalBill.itemCount}, ₹{canonicalBill.total})
                  </span>
                </button>
              </div>
              <div className="col-3">
                <button
                  type="button"
                  onClick={() => setStudentView('about')}
                  className={`btn btn-sm w-100 fw-bold py-2 d-flex flex-column align-items-center gap-1 ${
                    studentView === 'about' ? 'rvu-btn-emerald' : 'btn-outline-secondary'
                  }`}
                >
                  <Sparkles size={15} />
                  <span style={{ fontSize: 11 }}>About</span>
                </button>
              </div>
            </div>
          </nav>

          {/* STUDENT VIEW 1: MENU EXPLORER */}
          {studentView === 'menu' && <MenuView refine={refine} setRefine={setRefine} availableCartLines={availableCartLines} campusCombo={campusCombo} canteenFilter={canteenFilter} dietFilter={dietFilter} filteredSections={filteredSections} handleAddCampusCombo={handleAddCampusCombo} handleOpenCustomize={handleOpenCustomize} handleUpdateVariantQty={handleUpdateVariantQty} inStockOnly={inStockOnly} menuGridRef={menuGridRef} menuItems={menuItems} operatingState={operatingState} searchQuery={searchQuery} sessionUser={sessionUser} setCanteenFilter={setCanteenFilter} setDebouncedSearchQuery={setDebouncedSearchQuery} setDietFilter={setDietFilter} setEnlargedQrOrder={setEnlargedQrOrder} setInStockOnly={setInStockOnly} setSearchQuery={setSearchQuery} setSortOrder={setSortOrder} setStudentView={setStudentView} setUnder100Only={setUnder100Only} sortOrder={sortOrder} studentActiveOrders={studentActiveOrders} under100Only={under100Only} />}

          {/* Desktop Floating Tray Trigger Bar */}
          {studentView === 'menu' &&
            (canonicalBill.itemCount > 0 || unavailableCartLines.length > 0) &&
            !isDrawerOpen && <DesktopTrayBar canonicalBill={canonicalBill} setCheckoutStep={setCheckoutStep} setIsDrawerOpen={setIsDrawerOpen} unavailableCartLines={unavailableCartLines} />}

          {/* STUDENT VIEW 2: ACTIVE ORDERS & SIGNED BOARDING-PASS TICKETS */}
          {studentView === 'about' && <AboutView />}

          {studentView === 'orders' && <OrdersView handleCancelStudentOrder={handleCancelStudentOrder} handleReorderPastOrder={handleReorderPastOrder} handleRetrievePassByLookup={handleRetrievePassByLookup} lookupTokenInput={lookupTokenInput} lookupUsnInput={lookupUsnInput} notifPermission={notifPermission} printPass={printPass} printToken={printToken} sessionUser={sessionUser} setEnlargedQrOrder={setEnlargedQrOrder} setLookupTokenInput={setLookupTokenInput} setLookupUsnInput={setLookupUsnInput} setNotifPermission={setNotifPermission} setStudentView={setStudentView} studentScopedOrders={studentScopedOrders} />}

          {/* TWO-STEP PROGRESSIVE OFFCANVAS CHECKOUT TRAY */}
          {isDrawerOpen && <TrayDrawer availableCartLines={availableCartLines} canonicalBill={canonicalBill} checkoutLocationError={checkoutLocationError} checkoutLocationInput={checkoutLocationInput} checkoutNameError={checkoutNameError} checkoutNameInput={checkoutNameInput} checkoutNoteInput={checkoutNoteInput} checkoutStep={checkoutStep} checkoutTouched={checkoutTouched} checkoutUsnError={checkoutUsnError} checkoutUsnInput={checkoutUsnInput} dispatchCart={dispatchCart} drawerTrapRef={drawerTrapRef} evaluatedSlots={evaluatedSlots} handleInitiateUpiCheckout={handleInitiateUpiCheckout} handleRemoveUnavailableCartItems={handleRemoveUnavailableCartItems} handleUpdateVariantQty={handleUpdateVariantQty} isStep2FormValid={isStep2FormValid} locationTouched={locationTouched} maxCartPrepMins={maxCartPrepMins} setCheckoutLocationInput={setCheckoutLocationInput} setCheckoutNameInput={setCheckoutNameInput} setCheckoutNoteInput={setCheckoutNoteInput} setCheckoutStep={setCheckoutStep} setCheckoutTouched={setCheckoutTouched} setCheckoutUsnInput={setCheckoutUsnInput} setIsDrawerOpen={setIsDrawerOpen} setLocationTouched={setLocationTouched} setPrefs={setPrefs} showToast={showToast} unavailableCartLines={unavailableCartLines} />}

          {/* MODAL: DISH CUSTOMIZATION */}
          {customizingItem && <CustomizeModal customModalTrapRef={customModalTrapRef} customizingItem={customizingItem} handleConfirmCustomize={handleConfirmCustomize} selectedCustomIdx={selectedCustomIdx} setCustomizingItem={setCustomizingItem} setSelectedCustomIdx={setSelectedCustomIdx} />}

          {/* FULL-SCREEN HIGH-CONTRAST QR ENLARGE MODAL */}
          {enlargedQrOrder && <QrModal enlargeQrTrapRef={enlargeQrTrapRef} enlargedQrOrder={enlargedQrOrder} setEnlargedQrOrder={setEnlargedQrOrder} />}

          {/* STATIC-BACKDROP MODAL: CAMPUS UPI ESCROW PAYMENT */}
          {upiSession && <UpiModal handleConfirmUpiPayment={handleConfirmUpiPayment} setUpiSecondsLeft={setUpiSecondsLeft} setUpiSession={setUpiSession} showToast={showToast} upiSecondsLeft={upiSecondsLeft} upiSession={upiSession} />}

          {/* Institutional Student Footer (No FSSAI, No About & Study) */}
          <footer className="d-none d-md-block rvu-bg-emerald py-4 border-top border-4 rvu-border-saffron mt-auto">
            <div className="container-xl d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div>
                <strong className="d-block">
                  RVU Eats
                </strong>
                <small className="text-light opacity-75">
                  RV University, Bengaluru, Mysuru Road Campus
                </small>
              </div>
              <div className="d-flex gap-3 small fw-bold">
                <button
                  type="button"
                  onClick={() => setStudentView('menu')}
                  className="btn btn-link btn-sm text-light text-decoration-none p-0"
                >
                  Student Menu
                </button>
                <button
                  type="button"
                  onClick={() => setStudentView('orders')}
                  className="btn btn-link btn-sm text-light text-decoration-none p-0"
                >
                  Active Orders &amp; Passes
                </button>
                <button
                  type="button"
                  onClick={() => setIsSignOutModalOpen(true)}
                  className="btn btn-link btn-sm rvu-text-saffron text-decoration-none p-0"
                >
                  Switch Role / Sign Out
                </button>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* FOCUS-TRAPPED CONFIRMATION MODALS (SIGN OUT & RESET ORDERS TO 0) */}
      {isSignOutModalOpen && <SignOutDialog authContextValue={authContextValue} sessionUser={sessionUser} setIsSignOutModalOpen={setIsSignOutModalOpen} signOutTrapRef={signOutTrapRef} />}

      {isResetOrdersModalOpen && <ResetDialog handleConfirmResetOrdersToZero={handleConfirmResetOrdersToZero} resetConfirmText={resetConfirmText} resetOrdersTrapRef={resetOrdersTrapRef} setIsResetOrdersModalOpen={setIsResetOrdersModalOpen} setResetConfirmText={setResetConfirmText} />}
    </AuthContext.Provider>
  );
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container py-5 text-center">
        <h1 className="h4 fw-bolder">Something went wrong</h1>
        <p>Reload to continue. If it keeps happening, clear the saved data (this also removes orders stored on this device).</p>
        <button type="button" className="btn btn-primary me-2" onClick={() => window.location.reload()}>Reload</button>
        <button type="button" className="btn btn-outline-danger" onClick={() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignore */ } window.location.reload(); }}>Clear saved data &amp; reload</button>
      </div>
    );
  }
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(ErrorBoundary, null, React.createElement(App)));
