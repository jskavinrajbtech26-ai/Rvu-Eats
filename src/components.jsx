/* Shared UI widgets and the dish card. Owner: Person 1 */
/**
 * ============================================================================
 * SECTION 3: ACCESSIBILITY FOCUS TRAP, WEB AUDIO CHIME & ISOLATED LEAF WIDGETS
 * ============================================================================
 */

/**
 * Custom Accessibility Hook: useFocusTrap
 * Traps Tab/Shift+Tab inside active modals/drawers, closes on Escape,
 * and restores keyboard focus to the triggering element on close.
 */
function useFocusTrap(isOpen, onClose) {
  const containerRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;

    const getFocusable = () => {
      if (!containerRef.current) return [];
      return Array.from(
        containerRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    const focusTimer = setTimeout(() => {
      const items = getFocusable();
      if (items.length > 0) items[0].focus();
    }, 20);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !containerRef.current?.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !containerRef.current?.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  return containerRef;
}

/**
 * Focus-Aware Smooth Scroll Controller (Lenis-compatible + Native CSS Fallback)
 * Automatically pauses background scrolling whenever any modal or offcanvas drawer opens.
 */
function useSmoothScrollController(isOverlayOpen) {
  const lenisRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.Lenis !== 'function') return;

    const lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isOverlayOpen) {
      lenisRef.current?.stop();
      document.documentElement.classList.add('rvu-scroll-locked');
      document.body.classList.add('rvu-scroll-locked');
    } else {
      lenisRef.current?.start();
      document.documentElement.classList.remove('rvu-scroll-locked');
      document.body.classList.remove('rvu-scroll-locked');
    }

    return () => {
      document.documentElement.classList.remove('rvu-scroll-locked');
      document.body.classList.remove('rvu-scroll-locked');
    };
  }, [isOverlayOpen]);
}

/**
 * GPU-Accelerated Staggered Menu Card Reveal (GSAP or IntersectionObserver fallback)
 */
function useStaggeredMenuReveal(containerRef, dependencyKey) {
  useEffect(() => {
    const rootEl = containerRef.current;
    if (!rootEl) return;

    const cards = Array.from(rootEl.querySelectorAll('.rvu-dish-card'));
    if (cards.length === 0) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      cards.forEach((card) => {
        card.classList.remove('rvu-reveal-pending');
        card.classList.add('rvu-reveal-visible');
      });
      return;
    }

    if (window.gsap && typeof window.gsap.fromTo === 'function') {
      const tween = window.gsap.fromTo(
        cards,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        }
      );
      return () => tween.kill();
    }

    cards.forEach((card, idx) => {
      card.style.setProperty('--reveal-delay', `${Math.min(idx % 6, 5) * 55}ms`);
      card.classList.remove('rvu-reveal-visible');
      card.classList.add('rvu-reveal-pending');
    });

    if (typeof IntersectionObserver === 'undefined') {
      cards.forEach((card) => {
        card.classList.remove('rvu-reveal-pending');
        card.classList.add('rvu-reveal-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('rvu-reveal-pending');
            entry.target.classList.add('rvu-reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [containerRef, dependencyKey]);
}

/**
 * Web Audio API Two-Tone Kitchen KOT Arrival Chime
 */
function playKitchenKotChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playTone(587.33, 0, 0.22); // D5
    playTone(880.0, 0.16, 0.34); // A5
  } catch {
    // Audio blocked prior to user interaction; fail silently
  }
}

/**
 * Student-side "order ready" alerts (work only while this page is open on this device).
 */
function playOrderReadyChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.16;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Audio blocked before user interaction; fail silently
  }
}

function showBrowserNotification(title, body) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    // Notifications unsupported in this browser; fail silently
  }
}

/**
 * Self-Contained Leaf IST Clock Badge
 * Ticks every 1 second internally so parent menu grids never re-render on clock ticks.
 */
const IstClockBadge = memo(function IstClockBadge({ className = '' }) {
  const [nowIst, setNowIst] = useState(() => ISTEngine.getNowIST());

  useEffect(() => {
    const id = setInterval(() => setNowIst(ISTEngine.getNowIST()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className={`font-monospace fw-bold ${className}`}>
      {nowIst.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      })}{' '}
      {nowIst.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      })}{' '}
      IST
    </span>
  );
});

const PickupQRCode = memo(function PickupQRCode({ payload, sizePx = 136 }) {
  const svgMarkup = useMemo(
    () => QRGenerator.generateMatrixQRSVG(payload, sizePx),
    [payload, sizePx]
  );
  return (
    <div
      role="img"
      aria-label={`Signed QR Matrix for ${payload}`}
      className="d-inline-block rounded-3"
      style={{ backgroundColor: 'var(--qr-paper)', padding: 16 }}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
});

const DishArtwork = memo(function DishArtwork({ item }) {
  const svgMarkup = useMemo(() => getDishIllustrationSVG(item), [item]);
  if (item.image) {
    return (
      <div className="ratio ratio-16x9 bg-dark overflow-hidden">
        <img src={item.image} alt={item.name} className="w-100 h-100" style={{ objectFit: 'cover' }} />
      </div>
    );
  }
  return (
    <div
      className="ratio ratio-16x9 bg-dark overflow-hidden"
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
});

const DishCard = memo(function DishCard({
  item,
  itemVariants,
  onOpenCustomize,
  onUpdateQty
}) {
  const cardRef = useRef(null);
  const isVeg = item.diet === 'veg';
  const totalQtyForDish = itemVariants.reduce((s, v) => s + v.qty, 0);
  const standardVariant = itemVariants.find((v) => !v.customLabel);

  const handlePointerMove = useCallback((e) => {
    if (e.pointerType === 'touch') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const tiltRx = ((0.5 - yPct) * 8).toFixed(2);
    const tiltRy = ((xPct - 0.5) * 8).toFixed(2);

    el.style.setProperty('--tilt-rx', `${tiltRx}deg`);
    el.style.setProperty('--tilt-ry', `${tiltRy}deg`);
    el.style.setProperty('--glare-x', `${(xPct * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${(yPct * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-opacity', '1');
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.style.setProperty('--glare-opacity', '0');
  }, []);

  return (
    <div className="col">
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`card rvu-dish-card rounded-4 overflow-hidden h-100 shadow-sm ${
          !item.available ? 'opacity-75' : ''
        }`}
      >
        <div className="rvu-dish-glare" aria-hidden="true" />
        <div className="position-relative">
          <DishArtwork item={item} />

          <span
            className={`badge position-absolute top-0 start-0 m-2 ${
              isVeg ? 'rvu-badge-veg' : 'rvu-badge-nonveg'
            }`}
          >
            {isVeg ? 'Veg' : 'Non-veg'}
          </span>

          <span className="badge rvu-bg-emerald position-absolute top-0 end-0 m-2">
            ~{item.prepMins} mins
          </span>

          {item.tag && (
            <span className="badge rvu-bg-saffron position-absolute bottom-0 start-0 m-2">
              {item.tag}
            </span>
          )}
        </div>

        <div className="card-body d-flex flex-column justify-content-between gap-3">
          <div>
            <h3 className="h6 fw-bolder mb-1">{item.name}</h3>
            <p className="small text-body-secondary mb-2">{item.desc}</p>
            <small className="d-block fw-semibold" style={{ fontSize: 13, color: 'var(--bs-body-color)' }}>
              Allergens: <strong>{(item.allergens || ['None']).join(', ')}</strong>
            </small>

            {itemVariants.some((v) => v.customLabel) && (
              <div className="mt-2 d-flex flex-wrap gap-1">
                {itemVariants.map((v) => (
                  <span
                    key={v.key}
                    className="badge bg-warning-subtle text-warning-emphasis border border-warning"
                  >
                    {v.qty}× {v.customLabel || 'Standard'}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-top d-flex align-items-center justify-content-between gap-2">
            <div>
              <small className="text-body-secondary d-block" style={{ fontSize: 12 }}>
                Price
              </small>
              <strong className="fs-5 fw-bolder">₹{item.price}</strong>
            </div>

            {!item.available ? (
              <span className="badge rvu-bg-coral px-3 py-2">Sold Out</span>
            ) : totalQtyForDish === 0 ? (
              <div className="d-flex gap-1">
                <button
                  type="button"
                  onClick={() => onOpenCustomize(item)}
                  className="btn btn-outline-secondary btn-sm rounded-3 fw-bold"
                >
                  Customize
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, '', 1)}
                  className="btn rvu-btn-emerald btn-sm rounded-3 px-3"
                >
                  + Add
                </button>
              </div>
            ) : (
              <div className="d-flex align-items-center gap-1">
                <button
                  type="button"
                  onClick={() => onOpenCustomize(item)}
                  className="btn btn-outline-secondary btn-sm px-2 py-1"
                  title="Add customized variant"
                >
                  Customize
                </button>
                <div
                  className="btn-group btn-group-sm"
                  role="group"
                  aria-label={`Quantity controls for ${item.name}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const target =
                        standardVariant || itemVariants[itemVariants.length - 1];
                      if (target) {
                        onUpdateQty(target.itemId, target.customLabel, -1);
                      }
                    }}
                    className="btn rvu-btn-emerald"
                    aria-label={`Decrease quantity of ${item.name}`}
                  >
                    <Minus size={13} />
                  </button>
                  <span className="btn rvu-btn-emerald disabled opacity-100 fw-bolder px-2">
                    {totalQtyForDish}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, '', 1)}
                    className="btn rvu-btn-emerald"
                    aria-label={`Increase quantity of ${item.name}`}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
});

