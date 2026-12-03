/* Vendor kitchen terminal: queue, menu, archive, analytics, QR scanner. Owner: Person 2 */
/**
 * ============================================================================
 * SECTION 6: STANDALONE VENDOR KITCHEN TERMINAL
 * ============================================================================
 */
const VendorAnalyticsCharts = memo(function VendorAnalyticsCharts({
  slotDist,
  topItems,
  theme
}) {
  const echartsRef = useRef(null);
  const hasEcharts = typeof window !== 'undefined' && typeof window.echarts?.init === 'function';

  const slotEntries = Object.entries(slotDist);
  const maxSlotVal = Math.max(1, ...slotEntries.map(([, v]) => v));
  const maxItemQty = Math.max(1, ...topItems.map(([, q]) => q));

  useEffect(() => {
    if (!hasEcharts || !echartsRef.current) return;
    const styles = getComputedStyle(document.documentElement);
    const ctaColor = styles.getPropertyValue('--brand-cta').trim() || '#9E1B32';
    const textColor = styles.getPropertyValue('--text-main').trim() || '#0F172A';
    const borderColor = styles.getPropertyValue('--border-col').trim() || '#E2E8F0';

    const chart = window.echarts.init(echartsRef.current);
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 36, right: 16, top: 20, bottom: 32 },
      xAxis: {
        type: 'category',
        data: slotEntries.map(([label]) => label),
        axisLabel: { color: textColor, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: textColor, fontSize: 11 },
        splitLine: { lineStyle: { color: borderColor } }
      },
      series: [
        {
          name: 'Orders',
          type: 'bar',
          barMaxWidth: 38,
          data: slotEntries.map(([, val]) => val),
          itemStyle: { color: ctaColor, borderRadius: [6, 6, 0, 0] }
        }
      ]
    });

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [hasEcharts, slotEntries, theme]);

  return (
    <div className="row g-3">
      {/* Chart 1: Peak Break-Slot Demand (ECharts or Inline SVG Bar Chart) */}
      <div className="col-12 col-md-6">
        <div className="rvu-surface-box p-3 rounded-4 border h-100">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="h6 fw-bolder mb-0 d-flex align-items-center gap-2">
              <BarChart3 size={16} className="rvu-text-coral" /> Peak Break-Slot Demand
            </h3>
          </div>

          {hasEcharts ? (
            <div ref={echartsRef} style={{ width: '100%', height: 210 }} />
          ) : (
            <svg
              viewBox="0 0 360 190"
              className="w-100"
              role="img"
              aria-label="Peak Break-Slot Demand Bar Chart"
            >
              {[0, 0.5, 1].map((ratio) => {
                const y = 148 - ratio * 116;
                return (
                  <line
                    key={ratio}
                    x1="28"
                    y1={y}
                    x2="344"
                    y2={y}
                    stroke="var(--border-col)"
                    strokeDasharray="3 3"
                  />
                );
              })}
              {slotEntries.map(([label, val], idx) => {
                const barW = 46;
                const gap = 30;
                const x = 44 + idx * (barW + gap);
                const h = Math.max(4, (val / maxSlotVal) * 112);
                const y = 148 - h;
                return (
                  <g key={label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="6"
                      fill={idx % 2 === 0 ? 'var(--brand-cta)' : 'var(--brand-anchor)'}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--text-main)"
                    >
                      {val}
                    </text>
                    <text
                      x={x + barW / 2}
                      y="168"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--text-sub)"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Chart 2: Top Pre-Ordered Items (Inline SVG Horizontal Bar Chart) */}
      <div className="col-12 col-md-6">
        <div className="rvu-surface-box p-3 rounded-4 border h-100">
          <h3 className="h6 fw-bolder mb-3 d-flex align-items-center gap-2">
            <Award size={16} className="rvu-text-saffron" /> Top Pre-Ordered Items
          </h3>
          {topItems.length === 0 ? (
            <small className="text-body-secondary">
              No verified pre-orders recorded yet.
            </small>
          ) : (
            <svg
              viewBox={`0 0 360 ${Math.max(140, topItems.length * 36 + 12)}`}
              className="w-100"
              role="img"
              aria-label="Top Pre-Ordered Items Chart"
            >
              {topItems.map(([name, qty], idx) => {
                const y = 8 + idx * 36;
                const barWidth = Math.max(14, (qty / maxItemQty) * 210);
                const shortName = name.length > 26 ? `${name.slice(0, 25)}…` : name;
                return (
                  <g key={name}>
                    <text x="4" y={y + 11} fontSize="11" fontWeight="700" fill="var(--text-main)">
                      {idx + 1}. {shortName}
                    </text>
                    <rect
                      x="4"
                      y={y + 16}
                      width="210"
                      height="10"
                      rx="5"
                      fill="var(--border-col)"
                      opacity="0.45"
                    />
                    <rect
                      x="4"
                      y={y + 16}
                      width={barWidth}
                      height="10"
                      rx="5"
                      fill={idx === 0 ? 'var(--brand-accent)' : 'var(--brand-cta)'}
                    />
                    <text
                      x="224"
                      y={y + 25}
                      fontSize="11"
                      fontWeight="800"
                      fill="var(--brand-cta)"
                    >
                      {qty} sold
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
});

function VendorTerminal({
  theme,
  setTheme,
  menuItems,
  orders,
  newlyArrivedTokens,
  vendorSoundEnabled,
  onToggleVendorSound,
  onPersistMenu,
  onPersistOrders,
  onOpenResetModal,
  onOpenSignOutModal,
  showToast
}) {
  const { sessionUser } = useAuth();
  const [vendorTab, setVendorTab] = useState('queue');
  const [rejectReasons, setRejectReasons] = useState({});
  const [priceEdits, setPriceEdits] = useState({});
  const [scannerModalOpen, setScannerModalOpen] = useState(false);
  const [scannerInput, setScannerInput] = useState('');
  const [scannerFeedback, setScannerFeedback] = useState(null);
  const [scannerUsn, setScannerUsn] = useState('');
  useEffect(() => {
    if (!scannerModalOpen) setScannerUsn('');
  }, [scannerModalOpen]);

  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveStatusFilter, setArchiveStatusFilter] = useState('ALL');
  const [archivePage, setArchivePage] = useState(1);
  const ARCHIVE_PAGE_SIZE = 10;

  const scannerTrapRef = useFocusTrap(
    scannerModalOpen,
    useCallback(() => setScannerModalOpen(false), [])
  );
  useSmoothScrollController(scannerModalOpen);
  const holidayListExpired = ISTEngine.getNowIST().getFullYear() > HOLIDAYS_VALID_THROUGH_YEAR;

  const scopedIds =
    sessionUser.canteenScope === 'all-admin'
      ? Object.keys(CANTEEN_META)
      : [sessionUser.canteenScope];

  const openScopedCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          !['Completed', 'Cancelled', 'Rejected'].includes(o.overallStatus) &&
          (o.tickets || []).some(
            (t) =>
              scopedIds.includes(t.canteenId) &&
              !['Completed', 'Cancelled', 'Rejected'].includes(t.status)
          )
      ).length,
    [orders, scopedIds]
  );

  const computeAggregateStatus = (order) => {
    const liveTickets = (order.tickets || []).filter(
      (t) => t.status !== 'Rejected' && t.status !== 'Cancelled'
    );
    if (liveTickets.length === 0) {
      return (order.tickets || []).some((t) => t.status === 'Rejected') ? 'Rejected' : 'Cancelled';
    }
    if (liveTickets.every((t) => t.status === 'Completed')) return 'Completed';
    if (liveTickets.every((t) => t.status === 'Ready' || t.status === 'Completed')) {
      if (order.collectionPointId === 'quad-hub' && liveTickets.length > 1 && !order.hubConsolidated) {
        return 'Consolidating';
      }
      return 'Ready';
    }
    if (liveTickets.some((t) => t.status === 'Preparing' || t.status === 'Ready')) {
      return 'Preparing';
    }
    return 'Accepted';
  };

  const handleAdvanceTicket = (token, canteenId, targetStatus) => {
    const nowMs = Date.now();
    const nextOrders = orders.map((order) => {
      if (order.token !== token) return order;
      const nextTickets = order.tickets.map((t) => {
        if (t.canteenId !== canteenId) return t;
        const maxPrep = Math.max(...t.items.map((i) => i.prepMins || 10));
        return {
          ...t,
          status: targetStatus,
          updatedAtMs: nowMs,
          etaReadyAt: targetStatus === 'Preparing' ? nowMs + maxPrep * 60 * 1000 : t.etaReadyAt
        };
      });
      return {
        ...order,
        updatedAtMs: nowMs,
        tickets: nextTickets,
        overallStatus: computeAggregateStatus({ ...order, tickets: nextTickets })
      };
    });
    onPersistOrders(nextOrders);
    showToast(`#${token} (${CANTEEN_META[canteenId].name}): ${targetStatus}`);
  };

  const handleConfirmHubBag = (token) => {
    const nowMs = Date.now();
    const nextOrders = orders.map((order) => {
      if (order.token !== token) return order;
      const updated = { ...order, hubConsolidated: true, updatedAtMs: nowMs };
      return { ...updated, overallStatus: computeAggregateStatus(updated) };
    });
    onPersistOrders(nextOrders);
    showToast(`#${token} consolidated into 1 bag at Quadrangle Hub: Ready!`);
  };

  const handleRejectTicket = (token, canteenId) => {
    const reason = rejectReasons[`${token}-${canteenId}`] || 'Item Sold Out';
    let refundAmt = 0;
    const nowMs = Date.now();
    const nextOrders = orders.map((order) => {
      if (order.token !== token) return order;
      const nextTickets = order.tickets.map((t) => {
        if (t.canteenId !== canteenId || t.status !== 'Accepted') return t;
        refundAmt = t.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
        return { ...t, status: 'Rejected', rejectReason: reason, updatedAtMs: nowMs };
      });
      return {
        ...order,
        updatedAtMs: nowMs,
        tickets: nextTickets,
        overallStatus: computeAggregateStatus({ ...order, tickets: nextTickets }),
        refundInfo: `Refund of ₹${
          refundAmt +
          (computeAggregateStatus({ ...order, tickets: nextTickets }) === 'Rejected'
            ? order.collectionFee || 0
            : 0)
        } marked pending for rejected ${CANTEEN_META[canteenId].name} items (${reason}). The counter processes it manually.`
      };
    });
    onPersistOrders(nextOrders);
    showToast(`Ticket rejected (${reason}). Refund marked pending.`);
  };

  const handleSaveMenuPrice = (item, draftPrice) => {
    const parsed = parseInt(draftPrice, 10);
    if (isNaN(parsed) || parsed < 5 || parsed > 2000) {
      showToast('Enter a valid price (₹5 to ₹2000).');
      return;
    }
    const nowMs = Date.now();
    const nextMenu = menuItems.map((m) =>
      m.id === item.id ? { ...m, price: parsed, updatedAtMs: nowMs } : m
    );
    onPersistMenu(nextMenu);
    showToast(`Updated ${item.name} price to ₹${parsed} across tabs.`);
  };

  const handleToggleStock = (item) => {
    const nextAvail = !item.available;
    const nowMs = Date.now();
    const nextMenu = menuItems.map((m) =>
      m.id === item.id ? { ...m, available: nextAvail, updatedAtMs: nowMs } : m
    );
    onPersistMenu(nextMenu);
    showToast(`${item.name} marked ${nextAvail ? 'In Stock' : 'Sold Out'}.`);
  };

  const handleVerifyScannedPass = () => {
    const raw = scannerInput.trim();
    if (!raw) {
      setScannerFeedback({ ok: false, text: 'Enter or scan a Pickup Pass payload or Order ID.' });
      return;
    }

    let matchedOrder = null;
    if (raw.startsWith('RVU|')) {
      const [, orderId, usn, sig] = raw.split('|');
      const found = orders.find((o) => o.token === orderId && o.studentUsn === usn);
      const expectedSig = found
        ? QRGenerator.computeSignatureHash(`${orderId}|${usn}|${found.total}`)
        : '';
      if (!found || sig !== found.signature || sig !== expectedSig) {
        setScannerFeedback({
          ok: false,
          text: 'Invalid or tampered Pickup QR signature! Counter handover blocked.'
        });
        return;
      }
      matchedOrder = found;
    } else {
      const typedUsn = scannerUsn.trim().toUpperCase();
      if (!typedUsn) {
        setScannerFeedback({
          ok: false,
          text: 'A typed token alone is not enough: also enter the student’s USN, or scan the signed QR pass.'
        });
        return;
      }
      matchedOrder = orders.find(
        (o) =>
          o.token.toUpperCase() === raw.toUpperCase() &&
          (o.studentUsn || '').toUpperCase() === typedUsn
      );
      if (!matchedOrder) {
        setScannerFeedback({ ok: false, text: 'No active order matches that token and USN.' });
        return;
      }
    }

    let handedOver = 0;
    const nowMs = Date.now();
    const nextOrders = orders.map((o) => {
      if (o.token !== matchedOrder.token) return o;
      const nextTickets = o.tickets.map((t) => {
        if (scopedIds.includes(t.canteenId) && t.status === 'Ready') {
          handedOver++;
          return { ...t, status: 'Completed', updatedAtMs: nowMs };
        }
        return t;
      });
      return {
        ...o,
        updatedAtMs: nowMs,
        tickets: nextTickets,
        overallStatus: computeAggregateStatus({ ...o, tickets: nextTickets })
      };
    });

    if (handedOver === 0) {
      setScannerFeedback({
        ok: false,
        text: `Pass #${matchedOrder.token} is authentic, but has no "Ready" tickets for your counter.`
      });
      return;
    }

    onPersistOrders(nextOrders);
    setScannerFeedback({
      ok: true,
      text: `Verified #${matchedOrder.token} (${matchedOrder.studentName}): Marked Handed Over!`
    });
    showToast(`Order #${matchedOrder.token} handed over!`);
  };

  return (
    <div className="rvu-app-shell d-flex flex-column">
      <header className="navbar sticky-top rvu-bg-emerald border-bottom border-2 rvu-border-saffron shadow">
        <div className="container-xl d-flex flex-wrap align-items-center justify-content-between gap-2 py-1">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-3 rvu-bg-coral border border-2 rvu-border-saffron d-flex align-items-center justify-content-center"
              style={{ width: 42, height: 42 }}
            >
              <ChefHat size={20} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="fw-bolder fs-6">RVU Eats: Vendor Kitchen Terminal</span>
                <span className="badge rounded-pill text-bg-success d-inline-flex align-items-center gap-1">
                  <span className="rvu-live-dot bg-white" />
                  <HardDrive size={11} /> Saved on this device
                </span>
              </div>
              <small className="text-light opacity-75 d-block">
                Counter: <strong className="rvu-text-saffron">{sessionUser.label}</strong>,{' '}
                {openScopedCount} Active KOT Ticket(s)
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onToggleVendorSound}
              aria-label={vendorSoundEnabled ? 'Mute KOT Chime' : 'Enable KOT Chime'}
              className={`btn btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-1 ${
                vendorSoundEnabled ? 'btn-outline-warning' : 'btn-outline-secondary text-light'
              }`}
            >
              {vendorSoundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span className="d-none d-md-inline">
                {vendorSoundEnabled ? 'Sound On' : 'Muted'}
              </span>
            </button>

            <a
              href={`${window.location.href.split('#')[0]}#/student`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm rvu-btn-saffron rounded-3 d-inline-flex align-items-center gap-1"
            >
              <span>Open Student Login in New Tab</span>
              <ExternalLink size={13} />
            </a>

            
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle Light and Dark Theme"
              className="btn btn-sm btn-outline-light rounded-3"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={onOpenSignOutModal}
              className="btn btn-sm rvu-btn-coral rounded-3 d-inline-flex align-items-center gap-1 border border-white border-opacity-25"
            >
              <Lock size={13} />
              <span>Sign Out / Lock Terminal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container-xl py-4 flex-grow-1">
        <div className="card rvu-card rounded-4 p-4 shadow-sm">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 border-bottom">
            <div>
              <h1 className="h4 fw-bolder mb-0">Kitchen Operations Board</h1>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setScannerInput('');
                  setScannerFeedback(null);
                  setScannerModalOpen(true);
                }}
                className="btn rvu-btn-emerald btn-sm rounded-3 d-inline-flex align-items-center gap-2 px-3 py-2"
              >
                <ScanLine size={15} /> Verify Signed Pickup QR
              </button>
              <button
                type="button"
                onClick={onOpenResetModal}
                className="btn btn-outline-warning btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-2 px-3 py-2"
              >
                <RotateCcw size={14} /> Reset Orders to 0
              </button>
            </div>
          </div>

          {holidayListExpired && (
            <div className="alert alert-warning small mt-3 mb-0" role="alert">
              <strong>Holiday list is out of date.</strong> It only covers up to{' '}
              {HOLIDAYS_VALID_THROUGH_YEAR}. Ask the developer to add the new holidays, or students
              may be able to order on campus holidays.
            </div>
          )}

          <ul className="nav nav-tabs mt-3 mb-4" role="tablist">
            {[
              { id: 'queue', label: 'Live Slot Queue' },
              { id: 'menu', label: 'Menu & Stock Manager' },
              { id: 'completed', label: 'Completed Archive' },
              { id: 'analytics', label: 'Slot Demand & Analytics' }
            ].map((t) => (
              <li className="nav-item" key={t.id} role="presentation">
                <button
                  type="button"
                  role="tab"
                  aria-selected={vendorTab === t.id}
                  onClick={() => setVendorTab(t.id)}
                  className={`nav-link fw-bold small ${vendorTab === t.id ? 'active' : ''}`}
                >
                  {t.label}
                </button>
              </li>
            ))}
          </ul>

          {vendorTab === 'queue' && <QueueTab handleAdvanceTicket={handleAdvanceTicket} handleConfirmHubBag={handleConfirmHubBag} handleRejectTicket={handleRejectTicket} newlyArrivedTokens={newlyArrivedTokens} orders={orders} rejectReasons={rejectReasons} scopedIds={scopedIds} setRejectReasons={setRejectReasons} setScannerFeedback={setScannerFeedback} setScannerInput={setScannerInput} setScannerModalOpen={setScannerModalOpen} />}

          {vendorTab === 'menu' && <MenuTab handleSaveMenuPrice={handleSaveMenuPrice} handleToggleStock={handleToggleStock} menuItems={menuItems} priceEdits={priceEdits} scopedIds={scopedIds} setPriceEdits={setPriceEdits} />}

          {vendorTab === 'completed' && <ArchiveTab ARCHIVE_PAGE_SIZE={ARCHIVE_PAGE_SIZE} archivePage={archivePage} archiveSearch={archiveSearch} archiveStatusFilter={archiveStatusFilter} orders={orders} scopedIds={scopedIds} setArchivePage={setArchivePage} setArchiveSearch={setArchiveSearch} setArchiveStatusFilter={setArchiveStatusFilter} />}

          {vendorTab === 'analytics' && <AnalyticsTab orders={orders} scopedIds={scopedIds} theme={theme} />}
        </div>
      </main>

      {scannerModalOpen && <ScannerDialog handleVerifyScannedPass={handleVerifyScannedPass} orders={orders} scannerFeedback={scannerFeedback} scannerInput={scannerInput} scannerTrapRef={scannerTrapRef} scannerUsn={scannerUsn} scopedIds={scopedIds} setScannerInput={setScannerInput} setScannerModalOpen={setScannerModalOpen} setScannerUsn={setScannerUsn} />}
    </div>
  );
}

