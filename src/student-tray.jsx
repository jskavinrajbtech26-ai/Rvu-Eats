// Student portal: tray (presentational, props from App)

function TrayDrawer({ availableCartLines, canonicalBill, checkoutLocationError, checkoutLocationInput, checkoutNameError, checkoutNameInput, checkoutNoteInput, checkoutStep, checkoutTouched, checkoutUsnError, checkoutUsnInput, dispatchCart, drawerTrapRef, evaluatedSlots, handleInitiateUpiCheckout, handleRemoveUnavailableCartItems, handleUpdateVariantQty, isStep2FormValid, locationTouched, maxCartPrepMins, setCheckoutLocationInput, setCheckoutNameInput, setCheckoutNoteInput, setCheckoutStep, setCheckoutTouched, setCheckoutUsnInput, setIsDrawerOpen, setLocationTouched, setPrefs, showToast, unavailableCartLines }) {
  return (
    <>
      <div
        className="offcanvas-backdrop fade show"
        onClick={() => setIsDrawerOpen(false)}
      />
      <aside
        ref={drawerTrapRef}
        className="offcanvas offcanvas-end show rvu-card rvu-offcanvas-animate"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-label="Campus Pre-Order Tray"
        style={{ width: '100%', maxWidth: 440 }}
      >
        <div className="offcanvas-header border-bottom">
          <div>
            <h2 className="offcanvas-title h6 fw-bolder">Campus Pre-Order Tray</h2>
            {(canonicalBill.itemCount > 0 || unavailableCartLines.length > 0) && (
              <small className="fw-bold">
                <span
                  className={
                    checkoutStep === 1 ? 'rvu-text-coral' : 'text-body-secondary'
                  }
                >
                  1. Tray &amp; Slot
                </span>{' '}
                then{' '}
                <span
                  className={
                    checkoutStep === 2 ? 'rvu-text-coral' : 'text-body-secondary'
                  }
                >
                  2. Pickup &amp; Verify
                </span>
              </small>
            )}
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close Tray"
            onClick={() => setIsDrawerOpen(false)}
          />
        </div>
    
        <div className="offcanvas-body d-flex flex-column gap-3">
          {unavailableCartLines.length > 0 && (
            <div
              role="alert"
              aria-live="assertive"
              className="alert alert-danger border-danger mb-0 p-3 rounded-3"
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <strong className="small">
                  Sold Out Notice: {unavailableCartLines.length} item(s) became unavailable
                </strong>
                <button
                  type="button"
                  onClick={handleRemoveUnavailableCartItems}
                  className="btn btn-danger btn-sm fw-bold d-inline-flex align-items-center gap-1 flex-shrink-0"
                >
                  <Trash2 size={13} /> Remove Unavailable Items
                </button>
              </div>
              <ul className="list-unstyled small mb-0">
                {unavailableCartLines.map((u) => (
                  <li key={u.key}>
                    <strong>{u.dish.name}</strong> ({u.qty}×): Marked Sold Out by
                    kitchen
                  </li>
                ))}
              </ul>
            </div>
          )}
    
          {canonicalBill.itemCount === 0 && unavailableCartLines.length === 0 ? (
            <div className="p-4 rounded-4 border text-center my-auto">
              <ShoppingBag size={36} className="text-body-secondary mx-auto mb-2" />
              <p className="fw-bolder small mb-1">Your pre-order tray is empty</p>
              <small className="text-body-secondary d-block mb-3">
                Add dishes from MM Foods, Big Mingos, or Hari&apos;s Super Sandwich.
              </small>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="btn rvu-btn-emerald btn-sm px-4"
              >
                Explore Menu
              </button>
            </div>
          ) : checkoutStep === 1 ? (
            <>
              {canonicalBill.itemCount > 0 && (
                <>
                  <div className="alert alert-warning py-2 px-3 small mb-0">
                    <strong className="d-block">
                      {canonicalBill.canteenIds.length > 1
                        ? `Multi-Canteen Consolidation (${canonicalBill.canteenIds.length} Kitchens)`
                        : 'Single-Counter Express Pre-Order'}
                    </strong>
                    <span>
                      {canonicalBill.canteenIds.length > 1
                        ? 'Items from all selected canteens are staggered in prep and consolidated at pickup.'
                        : 'Skip the counter queue directly with your signed pickup pass.'}
                    </span>
                  </div>
    
                  {Object.values(CANTEEN_META).map((canteen) => {
                    const cLines = availableCartLines.filter(
                      (l) => l.dish.canteenId === canteen.id
                    );
                    if (cLines.length === 0) return null;
    
                    return (
                      <div key={canteen.id} className="rvu-surface-box p-3 rounded-3 border">
                        <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                          <strong className="small rvu-text-emerald">{canteen.name}</strong>
                          <small className="text-body-secondary" style={{ fontSize: 10 }}>
                            {canteen.windowLabel}
                          </small>
                        </div>
    
                        <div className="d-flex flex-column gap-2">
                          {cLines.map((line) => (
                            <div
                              key={line.key}
                              className="d-flex align-items-center justify-content-between gap-2"
                            >
                              <div className="text-truncate flex-grow-1">
                                <strong className="small d-block text-truncate">
                                  {line.dish.name}
                                </strong>
                                <small className="rvu-text-coral fw-semibold d-block">
                                  {line.customLabel || 'Standard Preparation'}
                                </small>
                                <small className="text-body-secondary">
                                  ₹{line.unitPrice} × {line.qty}
                                </small>
                              </div>
    
                              <div className="d-flex align-items-center gap-2">
                                <div className="btn-group btn-group-sm">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateVariantQty(
                                        line.itemId,
                                        line.customLabel,
                                        -1
                                      )
                                    }
                                    aria-label={`Decrease ${line.dish.name} quantity`}
                                    className="btn rvu-btn-emerald"
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <span className="btn rvu-btn-emerald disabled opacity-100 fw-bold px-2">
                                    {line.qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateVariantQty(
                                        line.itemId,
                                        line.customLabel,
                                        1
                                      )
                                    }
                                    aria-label={`Increase ${line.dish.name} quantity`}
                                    className="btn rvu-btn-emerald"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>
                                <strong className="small text-end" style={{ minWidth: 42 }}>
                                  ₹{line.lineTotal}
                                </strong>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
    
                  <div className="rvu-surface-box p-3 rounded-3 border">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label
                        htmlFor="slot-select"
                        className="small fw-bolder"
                      >
                        Break Pickup Slot (IST, 15m Cutoff)
                      </label>
                      <small className="font-monospace text-body-secondary">
                        Max Prep: {maxCartPrepMins}m
                      </small>
                    </div>
    
                    <select
                      id="slot-select"
                      value={canonicalBill.selectedSlot?.id || ''}
                      onChange={(e) => setPrefs((p) => ({ ...p, slotId: e.target.value }))}
                      className="form-select form-select-sm fw-bold"
                    >
                      {evaluatedSlots.map((s) => (
                        <option key={s.id} value={s.id} disabled={!s.available}>
                          {s.available
                            ? `${s.effectiveLabel} (${s.remaining} spots left)`
                            : `${s.label}: [${s.disabledReason}]`}
                        </option>
                      ))}
                    </select>
    
                    {canonicalBill.selectedSlot?.available &&
                      typeof canonicalBill.selectedSlot.minsToCutoff === 'number' && (
                        <small className="text-success fw-semibold d-block mt-1">
                          Cutoff closes in {canonicalBill.selectedSlot.minsToCutoff} min(s),{' '}
                          {canonicalBill.selectedSlot.remaining} live spots left.
                        </small>
                      )}
                  </div>
    
                  <div className="rvu-surface-box p-3 rounded-3 border small">
                    <div className="d-flex justify-content-between mb-1">
                      <span>Items &amp; Customizations</span>
                      <strong>₹{canonicalBill.subtotal}</strong>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span>{canonicalBill.point.isDelivery ? 'Delivery Fee' : 'Collection Desk Fee'}</span>
                      <strong>
                        {canonicalBill.fee === 0 ? '₹0 (Free)' : `₹${canonicalBill.fee}`}
                      </strong>
                    </div>
                    {canonicalBill.discount > 0 && (
                      <div className="d-flex justify-content-between text-success fw-bold mb-1">
                        <span>Campus Combo Concession</span>
                        <span>-₹{canonicalBill.discount}</span>
                      </div>
                    )}
                    <div className="pt-2 mt-2 border-top d-flex justify-content-between fw-bolder fs-6">
                      <span>Total Payable</span>
                      <span className="rvu-text-coral">₹{canonicalBill.total}</span>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="d-flex flex-column gap-2">
                <span className="small fw-bolder">
                  Select Collection Point
                </span>
                <div className="list-group">
                  {COLLECTION_POINTS.map((pt) => {
                    const disabled =
                      pt.batchOnly && !canonicalBill.selectedSlot?.isBatchDropSlot;
                    const selected = pt.id === canonicalBill.point.id && !disabled;
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          setPrefs((p) => ({ ...p, collectionPointId: pt.id }))
                        }
                        className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2 ${
                          selected ? 'active rvu-bg-emerald border-0' : ''
                        }`}
                      >
                        <div>
                          <strong className="small d-block">{pt.name}</strong>
                          <small className={selected ? 'text-light' : 'text-body-secondary'}>
                            {disabled
                              ? 'Available only for 10:45 AM & 1:15 PM batch drops'
                              : pt.note}
                          </small>
                        </div>
                        <span className="badge rvu-bg-saffron">
                          {pt.fee === 0 ? 'FREE' : `+₹${pt.fee}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
    
              {canonicalBill.point.isDelivery && (
                <div className="rvu-surface-box p-3 rounded-3 border d-flex flex-column gap-2">
                  <span className="small fw-bolder">Delivery Location</span>
                  <div>
                    <label
                      htmlFor="tray-location"
                      className="form-label small fw-bold mb-1"
                    >
                      Where should we bring it? * (building, floor, room)
                    </label>
                    <input
                      id="tray-location"
                      type="text"
                      maxLength={60}
                      value={checkoutLocationInput}
                      onChange={(e) => {
                        setCheckoutLocationInput(e.target.value);
                        if (!locationTouched) setLocationTouched(true);
                      }}
                      onBlur={() => setLocationTouched(true)}
                      placeholder="Block and room"
                      className={`form-control form-control-sm ${
                        locationTouched && checkoutLocationError ? 'is-invalid' : ''
                      }`}
                    />
                    {locationTouched && checkoutLocationError && (
                      <div className="invalid-feedback fw-semibold">
                        {checkoutLocationError}
                      </div>
                    )}
                  </div>
                  <small className="text-body-secondary">
                    A flat ₹{DELIVERY_FEE} delivery fee is added to your total.
                  </small>
                </div>
              )}
    
              <div className="rvu-surface-box p-3 rounded-3 border d-flex flex-column gap-3">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="small fw-bolder">
                    RVU Student Verification
                  </span>
                  <span className="badge text-bg-success">Strict Input Guard</span>
                </div>
    
                <div>
                  <label htmlFor="tray-name" className="form-label small fw-bold mb-1">
                    Full Name * (Letters, spaces, . &apos; - only)
                  </label>
                  <input
                    id="tray-name"
                    type="text"
                    maxLength={50}
                    value={checkoutNameInput}
                    onChange={(e) => {
                      setCheckoutNameInput(e.target.value);
                      if (!checkoutTouched.name) {
                        setCheckoutTouched((p) => ({ ...p, name: true }));
                      }
                    }}
                    onBlur={() => setCheckoutTouched((p) => ({ ...p, name: true }))}
                    className={`form-control form-control-sm ${
                      checkoutTouched.name && checkoutNameError ? 'is-invalid' : ''
                    }`}
                  />
                  {checkoutTouched.name && checkoutNameError && (
                    <div className="invalid-feedback fw-semibold">{checkoutNameError}</div>
                  )}
                </div>
    
                <div>
                  <label htmlFor="tray-usn" className="form-label small fw-bold mb-1">
                    RVU USN * (format: 1RVU XX DEPT NNN)
                  </label>
                  <input
                    id="tray-usn"
                    type="text"
                    maxLength={13}
                    value={checkoutUsnInput}
                    onChange={(e) => {
                      setCheckoutUsnInput(e.target.value.toUpperCase());
                      if (!checkoutTouched.usn) {
                        setCheckoutTouched((p) => ({ ...p, usn: true }));
                      }
                    }}
                    onBlur={() => setCheckoutTouched((p) => ({ ...p, usn: true }))}
                    className={`form-control form-control-sm font-monospace ${
                      checkoutTouched.usn && checkoutUsnError ? 'is-invalid' : ''
                    }`}
                  />
                  {checkoutTouched.usn && checkoutUsnError && (
                    <div className="invalid-feedback fw-semibold">{checkoutUsnError}</div>
                  )}
                </div>
    
                <div>
                  <label htmlFor="tray-note" className="form-label small fw-bold mb-1">
                    Kitchen / Dietary Note (Optional)
                  </label>
                  <input
                    id="tray-note"
                    type="text"
                    maxLength={120}
                    value={checkoutNoteInput}
                    onChange={(e) => setCheckoutNoteInput(e.target.value)}
                    className="form-control form-control-sm"
                    aria-describedby="tray-note-count"
                  />
                  <div id="tray-note-count" className="form-text text-end small">
                    {checkoutNoteInput.length}/120 characters
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
    
        {canonicalBill.itemCount > 0 && (
          <div className="p-3 border-top d-flex gap-2">
            {checkoutStep === 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    dispatchCart({ type: 'CLEAR_CART' });
                    setPrefs((p) => ({ ...p, comboApplied: false }));
                  }}
                  className="btn btn-outline-secondary btn-sm fw-bold px-3"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={unavailableCartLines.length > 0}
                  onClick={() => {
                    if (!canonicalBill.selectedSlot?.available) {
                      showToast('Please select an open IST break slot first.');
                      return;
                    }
                    setCheckoutStep(2);
                  }}
                  className="btn rvu-btn-emerald flex-grow-1 py-2 d-flex align-items-center justify-content-center gap-1"
                >
                  Continue to pickup details
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(1)}
                  className="btn btn-outline-secondary btn-sm fw-bold px-3 d-flex align-items-center gap-1"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="button"
                  disabled={!isStep2FormValid || unavailableCartLines.length > 0}
                  onClick={handleInitiateUpiCheckout}
                  className="btn rvu-btn-coral flex-grow-1 py-2"
                >
                  Pay via Campus UPI, ₹{canonicalBill.total}
                </button>
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
}

function CustomizeModal({ customModalTrapRef, customizingItem, handleConfirmCustomize, selectedCustomIdx, setCustomizingItem, setSelectedCustomIdx }) {
  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => setCustomizingItem(null)}
      />
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered" ref={customModalTrapRef}>
          <div className="modal-content rvu-card rvu-modal-animate rounded-4 overflow-hidden shadow-lg">
            <div className="modal-header rvu-bg-emerald border-0">
              <div>
                <small className="rvu-text-saffron fw-bold d-block">
                  {CANTEEN_META[customizingItem.canteenId]?.name}
                </small>
                <h2 className="modal-title h6 fw-bolder">{customizingItem.name}</h2>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => setCustomizingItem(null)}
                aria-label="Close"
              />
            </div>
            <div className="modal-body p-4">
              <p className="small text-body-secondary">{customizingItem.desc}</p>
              <span className="small fw-bolder d-block mb-2">
                Choose Preparation Variant
              </span>
              <div className="d-flex flex-column gap-2 mb-4">
                {[
                  { label: 'Standard Preparation', price: 0 },
                  ...(customizingItem.customizations || [])
                ].map((opt, idx) => (
                  <label
                    key={opt.label}
                    className={`p-3 rounded-3 border d-flex align-items-center justify-content-between ${
                      selectedCustomIdx === idx
                        ? 'border-warning bg-warning-subtle text-dark'
                        : 'rvu-surface-box'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <span className="d-flex align-items-center gap-2 small fw-bold">
                      <input
                        type="radio"
                        name="variantRadio"
                        checked={selectedCustomIdx === idx}
                        onChange={() => setSelectedCustomIdx(idx)}
                      />
                      {opt.label}
                    </span>
                    <strong className="small rvu-text-coral">
                      {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
                    </strong>
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={handleConfirmCustomize}
                className="btn rvu-btn-coral w-100 py-2"
              >
                Add Variant to Tray
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
