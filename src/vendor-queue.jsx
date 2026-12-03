// Kitchen terminal: queue (presentational, props from VendorTerminal)

function QueueTab({ handleAdvanceTicket, handleConfirmHubBag, handleRejectTicket, newlyArrivedTokens, orders, rejectReasons, scopedIds, setRejectReasons, setScannerFeedback, setScannerInput, setScannerModalOpen }) {

  const slotPrepMap = {};
  orders.forEach((ord) => {
    if (['Completed', 'Cancelled', 'Rejected'].includes(ord.overallStatus)) return;
    (ord.tickets || []).forEach((t) => {
      if (!scopedIds.includes(t.canteenId)) return;
      if (!['Accepted', 'Preparing'].includes(t.status)) return;
      if (!slotPrepMap[ord.slotLabel]) slotPrepMap[ord.slotLabel] = {};
      t.items.forEach((it) => {
        slotPrepMap[ord.slotLabel][it.name] =
          (slotPrepMap[ord.slotLabel][it.name] || 0) + it.qty;
      });
    });
  });

  const consolidatingOrders = orders.filter((o) => o.overallStatus === 'Consolidating');

  return (
    <div className="d-flex flex-column gap-4">
      <div className="alert alert-warning border-warning mb-0 rounded-3">
        <strong className="small d-block mb-1">
          Slot Prep-Quantity Batch Forecast (Live Cross-Tab Synced)
        </strong>
        {Object.keys(slotPrepMap).length === 0 ? (
          <span className="small">
            No pending items awaiting preparation in upcoming slots.
          </span>
        ) : (
          <div className="d-flex flex-column gap-1">
            {Object.entries(slotPrepMap).map(([slot, itemsObj]) => (
              <div key={slot} className="small d-flex flex-wrap align-items-center gap-1">
                <strong>{slot}:</strong>
                {Object.entries(itemsObj).map(([name, q]) => (
                  <span key={name} className="badge rvu-bg-emerald">
                    {q}× {name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {consolidatingOrders.length > 0 && (
        <div className="alert alert-success mb-0 rounded-3">
          <strong className="small d-block mb-2">
            Quadrangle Hub Runner Consolidation ({consolidatingOrders.length})
          </strong>
          <div className="row g-2">
            {consolidatingOrders.map((ord) => (
              <div className="col-12 col-md-6" key={ord.token}>
                <div className="rvu-surface-box rounded-3 border p-3 d-flex flex-row align-items-center justify-content-between gap-2">
                  <div>
                    <strong className="font-monospace rvu-text-coral">
                      #{ord.token}
                    </strong>
                    <small className="d-block text-body-secondary">
                      All {ord.tickets.length} kitchens Ready, Pack 1 consolidated bag
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleConfirmHubBag(ord.token)}
                    className="btn btn-success btn-sm fw-bold"
                  >
                    Confirm bag at hub
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className={`row g-3 ${
          scopedIds.length > 1 ? 'row-cols-1 row-cols-lg-3' : 'row-cols-1'
        }`}
      >
        {scopedIds.map((cid) => {
          const canteen = CANTEEN_META[cid];
          const openTickets = [];
          orders.forEach((order) => {
            const t = (order.tickets || []).find((tk) => tk.canteenId === cid);
            if (t && !['Completed', 'Cancelled', 'Rejected'].includes(t.status)) {
              openTickets.push({ order, ticket: t });
            }
          });
          openTickets.sort((a, b) => a.order.slotId.localeCompare(b.order.slotId));

          return (
            <div className="col" key={cid}>
              <div className="rvu-surface-box rounded-4 p-3 border h-100">
                <div className="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom">
                  <div>
                    <h2 className="h6 fw-bolder mb-0">{canteen.name}</h2>
                    <small className="text-body-secondary">Slot-Sorted KOT Queue</small>
                  </div>
                  <span className="badge rvu-bg-emerald rounded-pill">
                    {openTickets.length} Open
                  </span>
                </div>

                {openTickets.length === 0 ? (
                  <p className="small text-body-secondary text-center py-5 mb-0">
                    All tickets cleared for {canteen.name}.
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {openTickets.map(({ order, ticket }) => {
                      const isNewlyArrived = newlyArrivedTokens.has(order.token);
                      return (
                        <div
                          key={`${order.token}-${cid}`}
                          className={`rvu-surface-box rounded-3 border p-3 shadow-sm ${
                            isNewlyArrived ? 'rvu-new-ticket-pulse' : ''
                          }`}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <strong className="font-monospace rvu-text-coral">
                                #{order.token}
                              </strong>
                              {isNewlyArrived && (
                                <span className="badge rvu-bg-saffron">NEW</span>
                              )}
                            </div>
                            <span className="badge text-bg-warning">{ticket.status}</span>
                          </div>

                          <div className="small mb-2">
                            <strong className="d-block">
                              {order.studentName} ({order.studentUsn})
                            </strong>
                            <span className="text-body-secondary">
                              {order.effectiveSlotLabel}, {order.collectionPointName}
                            </span>
                          </div>

                          {order.isDelivery && (
                            <div className="rvu-bg-saffron rounded-2 px-2 py-1 small mb-2">
                              Deliver to: <strong>{order.deliveryLocation}</strong>
                            </div>
                          )}

                          {ticket.holdOffsetMins > 0 && ticket.status === 'Accepted' && (
                            <div className="alert alert-info py-1 px-2 small mb-2">
                              Staggered Fire: Hold start by {ticket.holdOffsetMins}m so
                              all canteen items finish hot together.
                            </div>
                          )}

                          {order.note && (
                            <div className="alert alert-warning py-1 px-2 small mb-2">
                              Note: <strong>{order.note}</strong>
                            </div>
                          )}

                          <ul className="list-unstyled small py-2 my-2 border-top border-bottom">
                            {ticket.items.map((it, i) => (
                              <li key={i} className="fw-bold">
                                {it.qty}× {it.name}
                                {it.customLabel && (
                                  <span className="rvu-text-coral">
                                    {' '}
                                    ({it.customLabel})
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>

                          {ticket.status === 'Accepted' && (
                            <div className="d-flex flex-column gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleAdvanceTicket(order.token, cid, 'Preparing')
                                }
                                className="btn rvu-btn-emerald btn-sm w-100"
                              >
                                Start preparing
                              </button>
                              <div className="input-group input-group-sm">
                                <select
                                  value={
                                    rejectReasons[`${order.token}-${cid}`] ||
                                    'Item Sold Out'
                                  }
                                  onChange={(e) =>
                                    setRejectReasons((r) => ({
                                      ...r,
                                      [`${order.token}-${cid}`]: e.target.value
                                    }))
                                  }
                                  className="form-select"
                                >
                                  <option value="Item Sold Out">Item Sold Out</option>
                                  <option value="Equipment Issue">Equipment Issue</option>
                                  <option value="Closing Early">Closing Early</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleRejectTicket(order.token, cid)}
                                  className="btn btn-outline-danger fw-bold"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          )}

                          {ticket.status === 'Preparing' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleAdvanceTicket(order.token, cid, 'Ready')
                              }
                              className="btn btn-success btn-sm w-100 fw-bold"
                            >
                              Mark ready for pickup
                            </button>
                          )}

                          {ticket.status === 'Ready' && (
                            <button
                              type="button"
                              onClick={() => {
                                setScannerInput(order.signedQrPayload);
                                setScannerFeedback(null);
                                setScannerModalOpen(true);
                              }}
                              className="btn btn-outline-success btn-sm w-100 fw-bold"
                            >
                              {order.isDelivery ? 'Hand Over to Delivery Runner' : 'Verify Pass & Hand Over'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ScannerDialog({ handleVerifyScannedPass, orders, scannerFeedback, scannerInput, scannerTrapRef, scannerUsn, scopedIds, setScannerInput, setScannerModalOpen, setScannerUsn }) {
  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => setScannerModalOpen(false)}
      />
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered" ref={scannerTrapRef}>
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 overflow-hidden shadow-lg">
            <div className="modal-header rvu-bg-emerald border-0">
              <div>
                <small className="rvu-text-saffron fw-bold d-block">
                  Counter Handover Verification
                </small>
                <h2 className="modal-title h6 fw-bolder">Verify Signed Pickup QR Pass</h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => setScannerModalOpen(false)}
                aria-label="Close"
              />
            </div>
            <div className="modal-body p-4 d-flex flex-column gap-3">
              <small className="text-body-secondary">
                Scan or paste the student&apos;s signed Pickup Pass payload (
                <span className="font-monospace">RVU|ORDER_ID|USN|SIG</span>) to verify
                authenticity and mark tickets <strong>Completed</strong>.
              </small>
              <div>
                  <section className="small rvu-surface-box rounded-3 border p-3" aria-label="How to verify a pickup pass">
                    <strong className="d-block mb-1">How to verify a pickup pass</strong>
                    <ol className="mb-2 ps-3">
                      <li>Ask the student to show their pass (Show QR on their Active Orders page).</li>
                      <li>Scan the code, or paste the text that starts with RVU|, or type the order token.</li>
                      <li>Press Verify. A green message means the pass is genuine and its ready items are handed over.</li>
                      <li>A red message means the pass is invalid, does not match, or has no ready items at this counter. Do not hand over food.</li>
                    </ol>
                    <span className="text-body-secondary">This check runs on this device only. It demonstrates the workflow; it is not a secure payment or identity check.</span>
                  </section>
                <label className="form-label small fw-bold">QR Payload or Order Token</label>
                <input
                  type="text"
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  placeholder="Paste the pass text or the order token"
                  className="form-control font-monospace small"
                />
              </div>
    
              {!scannerInput.trim().startsWith('RVU|') && (
                <div>
                  <label htmlFor="scanner-usn" className="form-label small fw-bold">
                    Student USN (required when typing a token)
                  </label>
                  <input
                    id="scanner-usn"
                    type="text"
                    maxLength={13}
                    value={scannerUsn}
                    onChange={(e) => setScannerUsn(e.target.value.toUpperCase())}
                    className="form-control font-monospace small"
                  />
                </div>
              )}
    
              {orders.filter((o) =>
                (o.tickets || []).some(
                  (t) => scopedIds.includes(t.canteenId) && t.status === 'Ready'
                )
              ).length > 0 && (
                <div className="d-flex flex-column gap-1">
                  <small className="fw-bold text-body-secondary">
                    Ready Passes Awaiting Scan:
                  </small>
                  {orders
                    .filter((o) =>
                      (o.tickets || []).some(
                        (t) => scopedIds.includes(t.canteenId) && t.status === 'Ready'
                      )
                    )
                    .map((o) => (
                      <button
                        key={o.token}
                        type="button"
                        onClick={() => setScannerInput(o.signedQrPayload)}
                        className="btn btn-outline-secondary btn-sm font-monospace d-flex justify-content-between"
                      >
                        <span>
                          #{o.token} ({o.studentUsn})
                        </span>
                        <span className="rvu-text-coral fw-bold">Fill QR</span>
                      </button>
                    ))}
                </div>
              )}
    
              {scannerFeedback && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className={`alert ${
                    scannerFeedback.ok ? 'alert-success' : 'alert-danger'
                  } py-2 small fw-bold mb-0`}
                >
                  {scannerFeedback.text}
                </div>
              )}
    
              <button
                type="button"
                onClick={handleVerifyScannedPass}
                className="btn rvu-btn-coral w-100 py-2"
              >
                Verify Signature &amp; Complete Handover
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
