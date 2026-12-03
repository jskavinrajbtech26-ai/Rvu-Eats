// Student portal: dialogs (presentational, props from App)

function QrModal({ enlargeQrTrapRef, enlargedQrOrder, setEnlargedQrOrder }) {
  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => setEnlargedQrOrder(null)}
      />
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered" ref={enlargeQrTrapRef}>
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 overflow-hidden shadow-lg text-center">
            <div className="modal-header rvu-bg-emerald border-0">
              <div className="text-start">
                <small className="rvu-text-saffron fw-bold d-block">
                  High-Contrast Outdoor Counter Scan
                </small>
                <h2 className="modal-title h6 font-monospace fw-bolder">
                  #{enlargedQrOrder.token}
                </h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => setEnlargedQrOrder(null)}
                aria-label="Close"
              />
            </div>
            <div className="modal-body p-4 d-flex flex-column align-items-center gap-3">
              <div
                className="rounded-4 border border-2 rvu-border-emerald shadow"
                style={{ backgroundColor: 'var(--qr-paper)' }}
              >
                <PickupQRCode payload={enlargedQrOrder.signedQrPayload} sizePx={236} />
                <div className="pb-3 font-monospace fw-bold text-dark small">
                  SIG: {enlargedQrOrder.signature}
                </div>
              </div>
              <div>
                <strong className="d-block">
                  {enlargedQrOrder.studentName} ({enlargedQrOrder.studentUsn})
                </strong>
                <small className="text-body-secondary">
                  {enlargedQrOrder.effectiveSlotLabel},{' '}
                  {enlargedQrOrder.collectionPointName}
                </small>
              </div>
              <button
                type="button"
                onClick={() => setEnlargedQrOrder(null)}
                className="btn rvu-btn-emerald w-100 py-2"
              >
                Done Scanning
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function UpiModal({ handleConfirmUpiPayment, setUpiSecondsLeft, setUpiSession, showToast, upiSecondsLeft, upiSession }) {
  return (
    <>
      <div className="modal-backdrop fade show" />
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        data-bs-backdrop="static"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 overflow-hidden shadow-lg">
            <div className="modal-header rvu-bg-emerald border-0">
              <div>
                <small className="rvu-text-saffron fw-bold d-block">
                  RVU Campus UPI Escrow
                </small>
                <h2 className="modal-title h6 fw-bolder">Complete UPI Payment</h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => {
                  setUpiSession(null);
                  showToast('Payment cancelled. No kitchen ticket dispatched.');
                }}
                aria-label="Close"
              />
            </div>
    
            {upiSession.status === 'PAYMENT_PENDING' && (
              <div className="modal-body p-4 text-center">
                <div className="rvu-surface-box d-flex justify-content-between align-items-center px-3 py-2 rounded-3 border mb-2 small font-monospace">
                  <span>{upiSession.orderId}</span>
                  <span className="fw-bolder text-warning-emphasis">
                    Expires {String(Math.floor(upiSecondsLeft / 60)).padStart(2, '0')}:
                    {String(upiSecondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
    
                <div className="progress mb-3" style={{ height: 6 }}>
                  <div
                    className="progress-bar rvu-bg-saffron"
                    role="progressbar"
                    style={{ width: `${(upiSecondsLeft / 180) * 100}%` }}
                  />
                </div>
    
                <p className="small text-body-secondary">
                  Paying <strong>RVU Canteen Hub</strong> for{' '}
                  <strong>
                    {upiSession.studentName} ({upiSession.studentUsn})
                  </strong>
                </p>
    
                <div
                  className="rounded-4 border border-2 rvu-border-emerald d-inline-block mb-3"
                  style={{ backgroundColor: 'var(--qr-paper)' }}
                >
                  <PickupQRCode payload={upiSession.upiUri} sizePx={152} />
                </div>
    
                <div className="mb-3">
                  <span className="badge text-bg-secondary font-monospace">
                    Demo only: not a real UPI account
                  </span>
                  <div className="h3 fw-bolder rvu-text-coral mt-2">
                    ₹{upiSession.total}
                  </div>
                </div>
    
                <small className="d-block text-body-secondary mb-2">
                  Simulated payment: no real money is charged and the bank is not contacted.
                </small>
    
                <div className="d-flex flex-column gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmUpiPayment}
                    className="btn rvu-btn-coral w-100 py-2"
                  >
                    Confirm UPI payment received
                  </button>
                  <div className="row g-2">
                    <div className="col-12">
                      <button
                        type="button"
                        onClick={() => setUpiSession(null)}
                        className="btn btn-outline-danger btn-sm w-100 fw-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
    
            {upiSession.status === 'PAYMENT_FAILED' && (
              <div className="modal-body p-5 text-center">
                <AlertCircle size={44} className="text-danger mx-auto mb-2" />
                <h3 className="h5 fw-bolder">Payment Not Completed</h3>
                <p className="small text-body-secondary mb-4">{upiSession.failReason}</p>
                <div className="row g-2">
                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => setUpiSession(null)}
                      className="btn btn-outline-secondary btn-sm w-100 fw-bold py-2"
                    >
                      Return to Tray
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => {
                        setUpiSecondsLeft(180);
                        setUpiSession((p) =>
                          p
                            ? {
                                ...p,
                                status: 'PAYMENT_PENDING',
                                expiresAt: Date.now() + 180 * 1000
                              }
                            : null
                        );
                      }}
                      className="btn rvu-btn-coral btn-sm w-100 py-2"
                    >
                      Retry Payment
                    </button>
                  </div>
                </div>
              </div>
            )}
    
            {upiSession.status === 'PAYMENT_VERIFIED' && (
              <div className="modal-body p-5 text-center">
                <CheckCircle2 size={44} className="text-success mx-auto mb-2" />
                <h3 className="h5 fw-bolder">UPI Payment Verified!</h3>
                <small className="text-body-secondary">
                  Generating signed Pickup Boarding Pass &amp; syncing to Vendor Kitchen...
                </small>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function SignOutDialog({ authContextValue, sessionUser, setIsSignOutModalOpen, signOutTrapRef }) {
  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => setIsSignOutModalOpen(false)}
      />
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-sm modal-dialog-centered" ref={signOutTrapRef}>
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 p-4 text-center shadow-lg">
            <LogOut size={38} className="rvu-text-coral mx-auto mb-2" />
            <h2 className="h6 fw-bolder">
              {sessionUser?.role === 'vendor'
                ? 'Lock Vendor Terminal?'
                : 'Sign Out of Student Portal?'}
            </h2>
            <p className="small text-body-secondary mb-3">
              Signed in as{' '}
              <strong>
                {sessionUser?.role === 'vendor'
                  ? sessionUser.label
                  : `${sessionUser?.name} (${sessionUser?.usn})`}
              </strong>
              . Returning to RVU Eats Campus Access Gateway.
            </p>
            <div className="row g-2">
              <div className="col-6">
                <button
                  type="button"
                  onClick={() => setIsSignOutModalOpen(false)}
                  className="btn btn-outline-secondary btn-sm w-100 fw-bold"
                >
                  Cancel
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  onClick={authContextValue.logout}
                  className="btn rvu-btn-coral btn-sm w-100"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ResetDialog({ handleConfirmResetOrdersToZero, resetConfirmText, resetOrdersTrapRef, setIsResetOrdersModalOpen, setResetConfirmText }) {
  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => setIsResetOrdersModalOpen(false)}
      />
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-sm modal-dialog-centered" ref={resetOrdersTrapRef}>
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 p-4 text-center shadow-lg">
            <RotateCcw size={38} className="text-danger mx-auto mb-2" />
            <h2 className="h6 fw-bolder">Reset All Local Orders to 0?</h2>
            <p className="small text-body-secondary mb-3">
              This deletes all stored orders across both portals and resets the daily order
              sequence counter to <strong>0</strong> (so your next order starts at{' '}
              <strong>-001</strong>).
            </p>
            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="Type RESET to confirm"
              aria-label="Type RESET to confirm"
              className="form-control form-control-sm text-center fw-bold mb-3"
            />
            <div className="row g-2">
              <div className="col-6">
                <button
                  type="button"
                  onClick={() => setIsResetOrdersModalOpen(false)}
                  className="btn btn-outline-secondary btn-sm w-100 fw-bold"
                >
                  Keep Orders
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  onClick={handleConfirmResetOrdersToZero}
                  disabled={resetConfirmText.trim().toUpperCase() !== 'RESET'}
                  className="btn rvu-btn-coral btn-sm w-100"
                >
                  Yes, Reset to 0
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
