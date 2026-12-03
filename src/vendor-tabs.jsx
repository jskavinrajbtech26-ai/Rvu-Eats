// Kitchen terminal: tabs (presentational, props from VendorTerminal)

function MenuTab({ handleSaveMenuPrice, handleToggleStock, menuItems, priceEdits, scopedIds, setPriceEdits }) {
  return (
    <div className="d-flex flex-column gap-4">
      {scopedIds.map((cid) => {
        const canteen = CANTEEN_META[cid];
        const cItems = menuItems.filter((m) => m.canteenId === cid);
        return (
          <div key={cid}>
            <h3 className="h6 fw-bolder mb-3">
              {canteen.name}: Live Menu Price &amp; Stock Control
            </h3>
            <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
              {cItems.map((it) => {
                const draftPrice = priceEdits[it.id] ?? it.price;
                return (
                  <div className="col" key={it.id}>
                    <div className="rvu-surface-box p-3 rounded-3 border h-100 d-flex flex-column justify-content-between gap-3">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <strong className="small">{it.name}</strong>
                        <div className="form-check form-switch m-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id={`stock-switch-${it.id}`}
                            checked={it.available}
                            onChange={() => handleToggleStock(it)}
                          />
                          <label
                            className="form-check-label small fw-bold"
                            htmlFor={`stock-switch-${it.id}`}
                          >
                            {it.available ? 'In Stock' : 'Sold Out'}
                          </label>
                        </div>
                      </div>
    
                      <div className="input-group input-group-sm">
                        <span className="input-group-text fw-bold">₹</span>
                        <input
                          type="number"
                          min={5}
                          max={2000}
                          value={draftPrice}
                          onChange={(e) =>
                            setPriceEdits((p) => ({ ...p, [it.id]: e.target.value }))
                          }
                          className="form-control fw-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMenuPrice(it, draftPrice)}
                          className="btn rvu-btn-emerald"
                        >
                          Save Price
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ArchiveTab({ ARCHIVE_PAGE_SIZE, archivePage, archiveSearch, archiveStatusFilter, orders, scopedIds, setArchivePage, setArchiveSearch, setArchiveStatusFilter }) {

  const q = archiveSearch.trim().toLowerCase();
  const fullArchive = [];
  orders.forEach((ord) => {
    (ord.tickets || []).forEach((t) => {
      if (
        scopedIds.includes(t.canteenId) &&
        ['Completed', 'Cancelled', 'Rejected'].includes(t.status)
      ) {
        if (archiveStatusFilter !== 'ALL' && t.status !== archiveStatusFilter) {
          return;
        }
        if (q) {
          const hay = `${ord.token} ${ord.studentName} ${ord.studentUsn} ${t.canteenName} ${t.items
            .map((i) => i.name)
            .join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        fullArchive.push({ ord, t });
      }
    });
  });

  const totalPages = Math.max(1, Math.ceil(fullArchive.length / ARCHIVE_PAGE_SIZE));
  const safePage = Math.min(archivePage, totalPages);
  const startIdx = (safePage - 1) * ARCHIVE_PAGE_SIZE;
  const paginatedItems = fullArchive.slice(startIdx, startIdx + ARCHIVE_PAGE_SIZE);

  return (
    <div className="d-flex flex-column gap-3">
      <div className="row g-2 align-items-center">
        <div className="col-12 col-md-6">
          <div className="input-group input-group-sm">
            <span className="input-group-text">
              <Search size={14} />
            </span>
            <input
              type="text"
              value={archiveSearch}
              onChange={(e) => {
                setArchiveSearch(e.target.value);
                setArchivePage(1);
              }}
              placeholder="Search archive by token, student name, USN, or dish..."
              className="form-control"
            />
            {archiveSearch && (
              <button
                type="button"
                onClick={() => {
                  setArchiveSearch('');
                  setArchivePage(1);
                }}
                className="btn btn-outline-secondary"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
        <div className="col-12 col-md-4">
          <select
            value={archiveStatusFilter}
            onChange={(e) => {
              setArchiveStatusFilter(e.target.value);
              setArchivePage(1);
            }}
            className="form-select form-select-sm fw-bold"
          >
            <option value="ALL">All Archived Statuses</option>
            <option value="Completed">Completed Handovers</option>
            <option value="Cancelled">Cancelled Orders</option>
            <option value="Rejected">Rejected Tickets</option>
          </select>
        </div>
        <div className="col-12 col-md-2 text-md-end small text-body-secondary">
          {fullArchive.length} record(s)
        </div>
      </div>

      {paginatedItems.length === 0 ? (
        <p className="small text-body-secondary text-center py-5 mb-0">
          No matching handed-over or cancelled tickets found.
        </p>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle small mb-0">
              <thead>
                <tr>
                  <th>Order Token</th>
                  <th>Canteen</th>
                  <th>Student</th>
                  <th>Items</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map(({ ord, t }, idx) => (
                  <tr key={`${ord.token}-${t.canteenId}-${idx}`}>
                    <td className="font-monospace fw-bold">#{ord.token}</td>
                    <td>{t.canteenName}</td>
                    <td>
                      {ord.studentName} ({ord.studentUsn})
                    </td>
                    <td>{t.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</td>
                    <td>
                      <span
                        className={`badge ${
                          t.status === 'Completed' ? 'text-bg-success' : 'rvu-bg-coral'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center pt-2 border-top">
              <small className="text-body-secondary">
                Showing {startIdx + 1} to 
                {Math.min(startIdx + ARCHIVE_PAGE_SIZE, fullArchive.length)} of{' '}
                {fullArchive.length}
              </small>
              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setArchivePage((p) => Math.max(1, p - 1))}
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <span className="btn btn-outline-secondary disabled opacity-100 fw-bold">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setArchivePage((p) => Math.min(totalPages, p + 1))}
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AnalyticsTab({ orders, scopedIds, theme }) {

  let rev = 0;
  let count = 0;
  const slotDist = { '10:45 AM': 0, '1:15 PM': 0, '4:15 PM': 0, 'Next Window': 0 };
  const itemSales = {};

  orders.forEach((ord) => {
    if (['Cancelled', 'Rejected'].includes(ord.overallStatus)) return;
    let hit = false;
    (ord.tickets || []).forEach((t) => {
      if (!scopedIds.includes(t.canteenId)) return;
      hit = true;
      t.items.forEach((i) => {
        rev += i.unitPrice * i.qty;
        itemSales[i.name] = (itemSales[i.name] || 0) + i.qty;
      });
    });
    if (hit) {
      count++;
      if (ord.slotLabel.includes('10:45')) slotDist['10:45 AM']++;
      else if (ord.slotLabel.includes('1:15')) slotDist['1:15 PM']++;
      else if (ord.slotLabel.includes('4:15')) slotDist['4:15 PM']++;
      else slotDist['Next Window']++;
    }
  });

  const topItems = Object.entries(itemSales)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-6">
          <div className="rvu-surface-box p-3 rounded-4 border">
            <span className="h3 fw-bolder rvu-text-coral d-block mb-0">{count}</span>
            <small className="fw-bold">Verified Pre-Orders</small>
          </div>
        </div>
        <div className="col-6">
          <div className="rvu-surface-box p-3 rounded-4 border">
            <span className="h3 fw-bolder rvu-text-coral d-block mb-0">₹{rev}</span>
            <small className="fw-bold">Counter Pre-Order Revenue</small>
          </div>
        </div>
      </div>

      <VendorAnalyticsCharts
        slotDist={slotDist}
        topItems={topItems}
        theme={theme}
      />
    </div>
  );
}
