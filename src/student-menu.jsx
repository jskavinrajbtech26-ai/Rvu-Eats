// Student portal: menu (presentational, props from App)

// Groups one canteen's dishes by category, keeping the menu order inside each group.
function groupByCategory(items) {
  const groups = new Map();
  items.forEach((item) => {
    if (!groups.has(item.category)) groups.set(item.category, []);
    groups.get(item.category).push(item);
  });
  return [...groups.entries()];
}

function MenuView({ refine, setRefine, availableCartLines, campusCombo, canteenFilter, dietFilter, filteredSections, handleAddCampusCombo, handleOpenCustomize, handleUpdateVariantQty, inStockOnly, menuGridRef, menuItems, operatingState, searchQuery, sessionUser, setCanteenFilter, setDebouncedSearchQuery, setDietFilter, setEnlargedQrOrder, setInStockOnly, setSearchQuery, setSortOrder, setStudentView, setUnder100Only, sortOrder, studentActiveOrders, under100Only }) {
  return (
    <main className="container-xl pt-3 pb-5 mb-5 flex-grow-1 rvu-has-bottom-nav">
      <div className="card rvu-card rounded-3 px-3 py-2 mb-3 shadow-sm">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span
              className={`badge rounded-pill d-inline-flex align-items-center gap-2 ${
                operatingState.isClosedNow ? 'rvu-bg-saffron' : 'text-bg-success'
              }`}
            >
              <span className="rvu-live-dot bg-white" />
              {operatingState.isClosedNow ? 'Next Working Day Mode' : 'IST Live'}
            </span>
    
            <span className="badge rounded-pill rvu-bg-emerald d-inline-flex align-items-center gap-1">
              <HardDrive size={11} /> Saved on this device
            </span>
    
            <IstClockBadge className="small" />
          </div>
    
          <small className="text-body-secondary">{operatingState.reason}</small>
        </div>
      </div>
    
      {studentActiveOrders.length > 0 && (
        <section className="card rvu-hero-gradient rounded-4 p-3 p-sm-4 mb-3 shadow">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <Sparkles size={16} className="rvu-text-saffron" />
              <h2 className="h6 fw-bolder rvu-text-saffron mb-0">
                Live Pickup Tracker ({studentActiveOrders.length} Active for{' '}
                {sessionUser.usn})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setStudentView('orders')}
              className="btn btn-link btn-sm rvu-text-saffron fw-bold p-0"
            >
              Open boarding passes
            </button>
          </div>
          <div className="row g-2">
            {studentActiveOrders.map((ord) => (
              <div className="col-12 col-md-6" key={ord.token}>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-between gap-2"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.18)'
                  }}
                >
                  <div className="text-truncate">
                    <span className="font-monospace fw-bold rvu-text-saffron me-2">
                      #{ord.token}
                    </span>
                    <span className="badge text-bg-success">{ord.overallStatus}</span>
                    <small className="d-block text-light opacity-75 text-truncate mt-1">
                      {ord.effectiveSlotLabel}, {ord.collectionPointName}
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnlargedQrOrder(ord)}
                    className="btn btn-sm rvu-btn-saffron flex-shrink-0 d-inline-flex align-items-center gap-1"
                  >
                    <Maximize2 size={13} /> Show QR
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    
      {/* Hero Banner + Dynamic Today's Campus Combo */}
      <section className="card rvu-hero-gradient rounded-4 p-4 p-lg-5 mb-4 shadow-lg">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-7">
            <h1 className="display-6 fw-bolder mb-2">
              Pre-order from 3 canteens.
              <span className="d-block mt-1">
                Ready at the break bell.
              </span>
            </h1>
            <p className="text-light opacity-75 mb-4">
              Unify orders from <strong>MM Foods</strong>, <strong>Big Mingos</strong>, and{' '}
              <strong>Hari&apos;s Super Sandwich</strong> in one tray. Pick up everything
              in a single bag at the Quadrangle Hub, or at each canteen&apos;s Express Window.
            </p>
            <p className="small text-light opacity-75 mb-3">
              Signed in as {sessionUser.name} ({sessionUser.usn})
            </p>
            <div className="d-flex flex-wrap gap-2">
              <a
                href="#menu-explorer"
                className="btn rvu-btn-saffron rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
              >
                <span>Explore Campus Menus</span>
              </a>
              <button
                type="button"
                onClick={() => setStudentView('orders')}
                className="btn btn-outline-light rounded-3 px-3 py-2 fw-bold"
              >
                My Pickup Passes
              </button>
            </div>
          </div>
    
          <div className="col-12 col-lg-5">
            <div
              className="rounded-4 p-4"
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.22)'
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small fw-bold rvu-text-saffron">
                  Save ₹{campusCombo.concession}
                </span>
              </div>
              <h2 className="h5 fw-bolder mb-1">
                {campusCombo.sandwich?.name} + {campusCombo.pastry?.name}
              </h2>
              <p className="small text-light opacity-75 mb-3">
                Today&apos;s combo pairs Hari&apos;s Super Sandwich with MM Foods. Pick up both in one bag at the
                Main Quadrangle Hub, or at each canteen&apos;s Express Window (you choose at checkout).
              </p>
              <div className="pt-3 border-top border-white border-opacity-10 d-flex align-items-center justify-content-between">
                <div>
                  <span className="h3 fw-bolder rvu-text-saffron me-2">
                    ₹{campusCombo.finalPrice}
                  </span>
                  <span className="text-light opacity-50 text-decoration-line-through">
                    ₹{campusCombo.originalPrice}
                  </span>
                  <small className="d-block rvu-text-saffron" style={{ fontSize: 11 }}>
                    Item prices are live from the menus; flat ₹{campusCombo.concession} combo discount
                  </small>
                </div>
                <button
                  type="button"
                  disabled={!campusCombo.isAvailable}
                  onClick={handleAddCampusCombo}
                  className="btn rvu-btn-coral rounded-3 px-3 py-2"
                >
                  {campusCombo.isAvailable ? '+ Add Combo' : 'Combo Sold Out'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    
      {/* Menu Explorer */}
      <section id="menu-explorer" ref={menuGridRef}>
        <div className="card rvu-card rounded-4 p-3 p-sm-4 mb-4 shadow-sm">
          <div className="row g-3 align-items-center justify-content-between">
            <div className="col-12 col-lg-8">
              <ul className="nav nav-pills rvu-pill-tabs mb-0" role="tablist">
                {[
                  { id: 'all', label: 'All Canteens' },
                  { id: 'mm-foods', label: 'MM Foods' },
                  { id: 'big-mingos', label: 'Big Mingos' },
                  { id: 'haris-sandwich', label: "Hari's Super Sandwich" }
                ].map((tab) => {
                  const count = menuItems.filter(
                    (m) =>
                      (tab.id === 'all' || m.canteenId === tab.id) &&
                      (!inStockOnly || m.available)
                  ).length;
                  return (
                    <li className="nav-item" key={tab.id}>
                      <button
                        type="button"
                        onClick={() => setCanteenFilter(tab.id)}
                        className={`nav-link ${canteenFilter === tab.id ? 'active' : ''}`}
                      >
                        {tab.label} ({count})
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
    
            <div className="col-12 col-lg-4">
              <div className="input-group">
                <span className="input-group-text">
                  <Search size={15} />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes or allergens"
                  aria-label="Search canteen dishes"
                  className="form-control form-control-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDebouncedSearchQuery('');
                    }}
                    className="btn btn-outline-secondary btn-sm"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
    
          <div className="pt-3 mt-3 border-top d-flex flex-wrap align-items-center gap-2">
            <span className="small fw-bold text-body-secondary d-inline-flex align-items-center gap-1 me-1">
              <SlidersHorizontal size={13} /> Filters:
            </span>
    
            {[
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Veg Only' },
              { id: 'nonveg', label: 'Non-Veg' }
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={dietFilter === d.id}
                onClick={() => setDietFilter(d.id)}
                className={`btn btn-sm rounded-3 fw-bold ${
                  dietFilter === d.id ? 'rvu-btn-coral' : 'btn-outline-secondary'
                }`}
              >
                {d.label}
              </button>
            ))}
    
            <button
              type="button"
              aria-pressed={under100Only}
              onClick={() => setUnder100Only((v) => !v)}
              className={`btn btn-sm rounded-3 fw-bold ${
                under100Only ? 'rvu-btn-coral' : 'btn-outline-secondary'
              }`}
            >
              Under ₹100
            </button>
    
            <button
              type="button"
              aria-pressed={inStockOnly}
              onClick={() => setInStockOnly((v) => !v)}
              className={`btn btn-sm rounded-3 fw-bold ${
                inStockOnly ? 'rvu-btn-coral' : 'btn-outline-secondary'
              }`}
            >
              In Stock Only
            </button>
    
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort dishes"
              className="form-select form-select-sm w-auto ms-auto fw-bold"
            >
              <option value="default">Sort: Recommended</option>
              <option value="prep-asc">Prep Time: Fastest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
    
        <div className="card rvu-card rounded-4 p-3 mb-4 shadow-sm" aria-label="Refine results">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <strong className="small">Refine results</strong>
            <button
              type="button"
              onClick={() => setRefine(DEFAULT_REFINE)}
              className="btn btn-link btn-sm p-0 fw-bold rvu-text-coral text-decoration-none"
            >
              Clear refinements
            </button>
          </div>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {MENU_CATEGORIES.map((category) => {
              const selected = refine.categories.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setRefine((r) => ({
                      ...r,
                      categories: selected
                        ? r.categories.filter((c) => c !== category)
                        : [...r.categories, category]
                    }))
                  }
                  className={`btn btn-sm rounded-pill fw-semibold ${
                    selected ? 'rvu-btn-coral' : 'btn-outline-secondary'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <label className="small fw-bold d-flex align-items-center gap-2 mb-0">
              Price
              <select
                value={refine.priceBand}
                onChange={(e) => setRefine((r) => ({ ...r, priceBand: e.target.value }))}
                className="form-select form-select-sm w-auto fw-semibold"
              >
                <option value="any">Any price</option>
                <option value="under50">Under ₹50</option>
                <option value="50to100">₹50 to ₹100</option>
                <option value="100to150">₹100 to ₹150</option>
                <option value="over150">Over ₹150</option>
              </select>
            </label>
            <label className="small fw-bold d-flex align-items-center gap-2 mb-0">
              Prep time
              <select
                value={refine.maxPrep}
                onChange={(e) => setRefine((r) => ({ ...r, maxPrep: Number(e.target.value) }))}
                className="form-select form-select-sm w-auto fw-semibold"
              >
                <option value={0}>Any</option>
                <option value={5}>Within 5 minutes</option>
                <option value={10}>Within 10 minutes</option>
              </select>
            </label>
          </div>
        </div>

        {filteredSections.length === 0 ? (
          <div className="card rvu-card rounded-4 p-5 text-center">
            <h3 className="h5 fw-bolder mb-1">No matching campus dishes</h3>
            <p className="small text-body-secondary mb-3">
              Try clearing your active dietary, budget, or stock filters.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  setCanteenFilter('all');
                  setDietFilter('all');
                  setUnder100Only(false);
                  setRefine(DEFAULT_REFINE);
                  setInStockOnly(true);
                  setSortOrder('default');
                  setSearchQuery('');
                  setDebouncedSearchQuery('');
                }}
                className="btn rvu-btn-emerald btn-sm px-4 py-2"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-5">
            {filteredSections.map(({ canteen, items }) => (
              <section key={canteen.id}>
                <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 pb-2 mb-3 border-bottom border-2">
                  <div>
                    <h2 className="h5 fw-bolder mb-0">{canteen.name}</h2>
                  </div>
                  <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning px-3 py-2">
                    {canteen.windowLabel}
                  </span>
                </div>
    
                  {groupByCategory(items).map(([category, categoryItems]) => (
                  <div key={category} className="mb-4">
                  <h3 className="h6 fw-bolder mb-3">{category}</h3>
                  <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                  {categoryItems.map((item) => {
                    const itemVariants = availableCartLines.filter(
                      (l) => l.itemId === item.id
                    );
                    return (
                      <DishCard
                        key={item.id}
                        item={item}
                        itemVariants={itemVariants}
                        onOpenCustomize={handleOpenCustomize}
                        onUpdateQty={handleUpdateVariantQty}
                      />
                    );
                  })}
                  </div>
                  </div>
                  ))}
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function DesktopTrayBar({ canonicalBill, setCheckoutStep, setIsDrawerOpen, unavailableCartLines }) {
  return (
    <div
      className="d-none d-md-block position-fixed end-0 p-3"
      style={{ bottom: 20, zIndex: 1025, maxWidth: 420, width: '100%' }}
    >
      <button
        type="button"
        onClick={() => {
          setCheckoutStep(1);
          setIsDrawerOpen(true);
        }}
        className="btn rvu-bg-emerald border border-2 rvu-border-saffron w-100 rounded-4 p-3 d-flex align-items-center justify-content-between shadow-lg"
      >
        <div className="text-start pe-2">
          <small className="rvu-text-saffron fw-bold d-block lh-sm">
            {canonicalBill.selectedSlot?.effectiveLabel || 'Select Break Slot'}
          </small>
          <strong className="small">
            {canonicalBill.itemCount} Item{canonicalBill.itemCount > 1 ? 's' : ''}, ₹
            {canonicalBill.total}
            {unavailableCartLines.length > 0 && (
              <span className="text-warning ms-1">
                ({unavailableCartLines.length} sold out)
              </span>
            )}
          </strong>
        </div>
        <span className="badge rvu-bg-coral px-3 py-2 fs-6">Review tray</span>
      </button>
    </div>
  );
}
