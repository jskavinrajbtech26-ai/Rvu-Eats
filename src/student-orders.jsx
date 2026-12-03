// Student portal: orders (presentational, props from App)

function OrdersView({ handleCancelStudentOrder, handleReorderPastOrder, handleRetrievePassByLookup, lookupTokenInput, lookupUsnInput, notifPermission, printPass, printToken, sessionUser, setEnlargedQrOrder, setLookupTokenInput, setLookupUsnInput, setNotifPermission, setStudentView, studentScopedOrders }) {
  return (
    <section className="container-lg py-4 mb-5 flex-grow-1 rvu-has-bottom-nav">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h1 className="h4 fw-bolder mb-0">
            Active Orders &amp; Pickup Passes
          </h1>
          <small className="text-body-secondary">
            Scoped to logged-in student{' '}
            <strong>
              {sessionUser.name} ({sessionUser.usn})
            </strong>{' '}
            Status updates arrive from the Vendor Kitchen Terminal open on this same device.
          </small>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const result = await Notification.requestPermission();
                  setNotifPermission(result || Notification.permission);
                } catch {
                  // ignore: browser does not support the permission prompt
                }
              }}
              className="btn btn-outline-secondary btn-sm rounded-3 fw-bold"
            >
              Enable ready alerts (this device)
            </button>
          )}
          <button
            type="button"
            onClick={() => setStudentView('menu')}
            className="btn rvu-btn-emerald btn-sm rounded-3 px-3"
          >
            + Order More Food
          </button>
        </div>
      </div>
    
      <section className="card rvu-card rounded-4 p-3 p-sm-4 mb-4 shadow-sm" aria-labelledby="how-pickup-works">
        <h2 id="how-pickup-works" className="h6 fw-bolder mb-2">How pickup works</h2>
        <ol className="small mb-3 ps-3">
          <li className="mb-1"><strong>Pay.</strong> Your order gets a token number, for example RVU-261203-001.</li>
          <li className="mb-1"><strong>Wait for the kitchen.</strong> The status moves from Accepted to Preparing to Ready.</li>
          <li className="mb-1"><strong>Collect.</strong> When the status says Ready, show your pass QR code at the counter. Use Show QR to open it.</li>
          <li><strong>Handover.</strong> Counter staff scan the code. The order then shows Completed.</li>
        </ol>
        <h3 className="h6 fw-bolder mb-2">What the statuses mean</h3>
        <dl className="small row mb-0">
          <dt className="col-sm-3">Accepted</dt><dd className="col-sm-9">The canteen has received your order.</dd>
          <dt className="col-sm-3">Preparing</dt><dd className="col-sm-9">The food is being made.</dd>
          <dt className="col-sm-3">Consolidating</dt><dd className="col-sm-9">Items from several canteens are being packed into one bag at the Quadrangle Hub.</dd>
          <dt className="col-sm-3">Ready</dt><dd className="col-sm-9">Show your QR code at the counter.</dd>
          <dt className="col-sm-3">Completed</dt><dd className="col-sm-9">The food has been handed over.</dd>
        </dl>
        <p className="small text-body-secondary mt-3 mb-0">
          You can cancel an order only while all of its items are still Accepted. Reorder adds the same items to your tray again.
        </p>
      </section>

      <form
        onSubmit={handleRetrievePassByLookup}
        className="card rvu-card rounded-3 p-3 mb-4 shadow-sm"
      >
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-4">
            <strong className="small d-block">Retrieve Pass by Token + USN</strong>
            <small className="text-body-secondary" style={{ fontSize: 11 }}>
              Look up a pass placed on this device under another USN.
            </small>
          </div>
          <div className="col-6 col-md-3">
            <input
              type="text"
              value={lookupTokenInput}
              onChange={(e) => setLookupTokenInput(e.target.value.toUpperCase())}
              placeholder="Order token"
              className="form-control form-control-sm font-monospace"
            />
          </div>
          <div className="col-6 col-md-3">
            <input
              type="text"
              value={lookupUsnInput}
              onChange={(e) => setLookupUsnInput(e.target.value.toUpperCase())}
              placeholder="RVU USN: 1RVU XX DEPT NNN"
              className="form-control form-control-sm font-monospace"
            />
          </div>
          <div className="col-12 col-md-2">
            <button type="submit" className="btn rvu-btn-emerald btn-sm w-100">
              Retrieve Pass
            </button>
          </div>
        </div>
      </form>
    
      {studentScopedOrders.length === 0 ? (
        <div className="card rvu-card rounded-4 p-5 text-center">
          <Ticket size={40} className="rvu-text-saffron mx-auto mb-3" />
          <h2 className="h5 fw-bolder mb-1">No Pickup Passes Yet</h2>
          <p className="small text-body-secondary mb-4">
            Pre-order from MM Foods, Big Mingos, or Hari&apos;s Super Sandwich to generate a
            cryptographically signed boarding-pass QR ticket.
          </p>
          <div>
            <button
              type="button"
              onClick={() => setStudentView('menu')}
              className="btn rvu-btn-emerald px-4 py-2"
            >
              Browse Canteen Menus
            </button>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {studentScopedOrders.map((ord) => {
            const isActive = !['Completed', 'Cancelled', 'Rejected'].includes(
              ord.overallStatus
            );
            const canCancel =
              isActive && (ord.tickets || []).every((t) => t.status === 'Accepted');
            const stages = ['Accepted', 'Preparing', 'Consolidating', 'Ready'];
            const stageIdx =
              ord.overallStatus === 'Completed'
                ? 3
                : Math.max(0, stages.indexOf(ord.overallStatus));
    
            return (
              <article
                key={ord.token}
                className={`card rvu-card rounded-4 overflow-hidden shadow ${
                  isActive ? 'border-2 rvu-border-emerald' : 'opacity-75'
                } ${printToken === ord.token ? 'rvu-print-target' : ''}`}
              >
                <div className="rvu-bg-emerald px-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div>
                    <small className="rvu-text-saffron fw-bold d-block">
                      RVU Campus Boarding Pass, {ord.createdAtIST}
                    </small>
                    <h3 className="h4 font-monospace fw-bolder mb-0">#{ord.token}</h3>
                  </div>
                  <span
                    className={`badge rounded-pill px-3 py-2 ${
                      ord.overallStatus === 'Ready'
                        ? 'text-bg-success'
                        : ord.overallStatus === 'Cancelled' ||
                            ord.overallStatus === 'Rejected'
                          ? 'rvu-bg-coral'
                          : 'rvu-bg-saffron'
                    }`}
                  >
                    {ord.overallStatus}
                  </span>
                </div>
    
                <div className="card-body p-4">
                  <div className="d-flex flex-column flex-sm-row justify-content-between gap-4">
                    <div className="small">
                      <p className="fw-bolder mb-1">
                        {ord.studentName},{' '}
                        <span className="font-monospace">{ord.studentUsn}</span>
                      </p>
                      <p className="text-body-secondary mb-1">
                        Break Slot: <strong>{ord.effectiveSlotLabel}</strong>
                      </p>
                      <p className="text-body-secondary mb-1">
                        Collection Point: <strong>{ord.collectionPointName}</strong>
                      </p>
                      {ord.isDelivery && (
                        <p className="text-body-secondary mb-1">
                          Deliver to: <strong>{ord.deliveryLocation}</strong>
                        </p>
                      )}
                      <p className="fw-bold rvu-text-coral mb-2">
                        Total Paid via UPI: ₹{ord.total}
                      </p>
                      {ord.note && (
                        <div className="alert alert-warning py-1 px-2 mb-2">
                          Kitchen Note: &ldquo;{ord.note}&rdquo;
                        </div>
                      )}
                      {ord.refundInfo && (
                        <p className="fw-bold text-success mb-0">{ord.refundInfo}</p>
                      )}
                    </div>
    
                    {isActive && (
                      <div className="text-center align-self-center align-self-sm-start">
                        <div
                          className="rounded-4 border border-2 rvu-border-emerald d-inline-block shadow-sm"
                          style={{ backgroundColor: 'var(--qr-paper)' }}
                        >
                          <PickupQRCode payload={ord.signedQrPayload} sizePx={116} />
                          <small
                            className="font-monospace fw-bold text-dark d-block pb-2"
                            style={{ fontSize: 10 }}
                          >
                            SIG: {ord.signature}
                          </small>
                        </div>
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => setEnlargedQrOrder(ord)}
                            className="btn btn-sm rvu-btn-saffron rounded-3 d-inline-flex align-items-center gap-1"
                          >
                            <Maximize2 size={13} /> Full-Screen QR
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
    
                  <div className="rvu-ticket-perforation my-3" />
    
                  {isActive && (
                    <div className="row g-2 mb-3 text-center">
                      {stages.map((st, idx) => {
                        const done = idx <= stageIdx;
                        return (
                          <div className="col-3" key={st}>
                            <div
                              className={`rounded-pill mb-1 ${
                                done ? 'bg-success' : 'bg-secondary bg-opacity-25'
                              }`}
                              style={{ height: 6 }}
                            />
                            <small className={done ? 'fw-bolder' : 'text-body-secondary'}>
                              {st}
                            </small>
                          </div>
                        );
                      })}
                    </div>
                  )}
    
                  <div className="row g-2">
                    {(ord.tickets || []).map((t) => (
                      <div className="col-12 col-sm-6" key={t.canteenId}>
                        <div className="rvu-surface-box p-3 rounded-3 border h-100">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <strong className="small">{t.canteenName}</strong>
                            <span className="badge rvu-bg-emerald">{t.status}</span>
                          </div>
                          {t.holdOffsetMins > 0 && t.status === 'Accepted' && (
                            <small className="text-warning-emphasis fw-semibold d-block mb-1">
                              Staggered fire: starts {t.holdOffsetMins}m after slower
                              dishes.
                            </small>
                          )}
                          {t.rejectReason && (
                            <small className="text-danger fw-bold d-block mb-1">
                              Rejected: {t.rejectReason}
                            </small>
                          )}
                          <small className="text-body-secondary">
                            {t.items
                              .map(
                                (i) =>
                                  `${i.qty}× ${i.name}${
                                    i.customLabel ? ` (${i.customLabel})` : ''
                                  }`
                              )
                              .join(', ')}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
    
                  <div className="pt-3 mt-3 border-top d-flex flex-wrap justify-content-end gap-2">
                    <button
                      type="button"
                      onClick={() => printPass(ord.token)}
                      className="btn btn-outline-secondary btn-sm fw-bold"
                    >
                      Print Pass
                    </button>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelStudentOrder(ord.token)}
                        className="btn btn-outline-danger btn-sm fw-bold"
                      >
                        Cancel Order (Full Refund)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleReorderPastOrder(ord)}
                      className="btn rvu-btn-emerald btn-sm fw-bold d-inline-flex align-items-center gap-1"
                    >
                      <RefreshCw size={13} /> Reorder
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
