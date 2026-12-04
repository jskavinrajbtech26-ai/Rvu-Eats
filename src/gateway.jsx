/* Campus access gateway (student and vendor login). Owner: Person 4 */
/**
 * ============================================================================
 * SECTION 5: MANDATORY CAMPUS ACCESS GATEWAY (STUDENT & VENDOR LOGIN)
 * ============================================================================
 */
function CampusAccessGateway({ theme, setTheme }) {
  const { loginStudent, loginVendor } = useAuth();
  const [roleTab, setRoleTab] = useState('student');

  // Student Login State
  const [studentName, setStudentName] = useState('');
  const [studentUsn, setStudentUsn] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [touched, setTouched] = useState({ name: false, usn: false, email: false });
  const [studentFormErr, setStudentFormErr] = useState('');

  // Vendor Login State
  const [vendorCanteen, setVendorCanteen] = useState('mm-foods');
  const [vendorPin, setVendorPin] = useState('');
  const [vendorFormErr, setVendorFormErr] = useState('');

  const nameError = useMemo(
    () => RVU_VALIDATION_CONFIG.validateFullName(studentName),
    [studentName]
  );
  const usnError = useMemo(
    () => RVU_VALIDATION_CONFIG.validateUsn(studentUsn),
    [studentUsn]
  );
  const emailError = useMemo(
    () => RVU_VALIDATION_CONFIG.validateEmail(studentEmail),
    [studentEmail]
  );

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    setTouched({ name: true, usn: true, email: true });
    if (nameError || usnError || emailError) {
      setStudentFormErr(nameError || usnError || emailError);
      return;
    }
    setStudentFormErr('');
    loginStudent({
      name: studentName.trim(),
      usn: studentUsn.trim().toUpperCase(),
      email: studentEmail.trim().toLowerCase()
    });
  };

  const handleVendorSubmit = async (e) => {
    e.preventDefault();
    const lock = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.PIN_LOCK), { fails: 0, until: 0 });
    if (Date.now() < lock.until) {
      const wait = Math.ceil((lock.until - Date.now()) / 1000);
      setVendorFormErr(`Too many wrong PINs. Wait ${wait} seconds and try again.`);
      return;
    }
    const auth = vendorCanteen === 'all-admin' ? ADMIN_PIN_AUTH : CANTEEN_META[vendorCanteen];
    const ok = await verifyPin(vendorPin.trim(), auth);
    if (!ok) {
      const fails = lock.fails + 1;
      sessionStorage.setItem(
        STORAGE_KEYS.PIN_LOCK,
        JSON.stringify(fails >= PIN_MAX_TRIES ? { fails: 0, until: Date.now() + PIN_LOCK_MS } : { fails, until: 0 })
      );
      setVendorFormErr(
        `Wrong Kitchen PIN for ${
          vendorCanteen === 'all-admin'
            ? 'Campus Dining Supervisor'
            : CANTEEN_META[vendorCanteen]?.name
        }. ${fails >= PIN_MAX_TRIES ? `Locked for ${PIN_LOCK_MS / 1000} seconds.` : `${PIN_MAX_TRIES - fails} tries left.`}`
      );
      return;
    }
    sessionStorage.removeItem(STORAGE_KEYS.PIN_LOCK);
    setVendorFormErr('');
    setVendorPin('');
    loginVendor(vendorCanteen);
  };

  return (
    <div className="rvu-app-shell d-flex flex-column justify-content-between">
      <header className="navbar rvu-navbar py-3 border-bottom shadow-sm">
        <div className="container-xl d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-3 rvu-bg-emerald border border-2 rvu-border-saffron d-flex align-items-center justify-content-center shadow-sm"
              style={{ width: 44, height: 44 }}
            >
              <Utensils size={20} />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="fw-bolder fs-5">
                  RVU <span className="rvu-text-coral">Eats</span>
                </span>
                <span className="badge rvu-bg-emerald rvu-text-saffron border rvu-border-saffron">
                  Campus Pre-Orders
                </span>
              </div>
              <small className="text-body-secondary d-block">
                RV University, Bengaluru, Campus Access Gateway
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="badge rounded-pill text-bg-success d-none d-lg-inline-flex align-items-center gap-1 px-3 py-2">
              <HardDrive size={13} /> Saved on this device
            </span>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle Light and Dark Theme"
              className="btn btn-sm btn-outline-secondary rounded-3 d-inline-flex align-items-center gap-2 px-2 py-1"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span className="small fw-bold d-none d-md-inline">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="container-xl my-auto py-4 py-lg-5">
        <div className="row g-4 align-items-stretch justify-content-center">
          {/* Left Botanical Emerald Institutional Info Panel */}
          <div className="col-12 col-lg-5">
            <div className="card h-100 rounded-4 p-4 p-sm-5 rvu-hero-gradient shadow-lg border-0 d-flex flex-column justify-content-between">
              <div>
                <h1 className="h3 fw-bolder mb-2">RVU Eats: Campus Access Gateway</h1>
                <p className="small text-light opacity-75 mb-4">
                  Sign in with your RVU Student credentials to pre-order across all 3 campus
                  canteens, or authenticate with your Canteen Counter PIN to open the live Vendor
                  Kitchen Terminal.
                </p>

                <div className="d-flex flex-column gap-2">
                  {Object.values(CANTEEN_META).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-3 p-3 d-flex align-items-center justify-content-between"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.09)',
                        border: '1px solid rgba(255,255,255,0.16)'
                      }}
                    >
                      <div>
                        <strong className="d-block small text-white">{c.name}</strong>
                      </div>
                      <span className="badge bg-dark font-monospace rvu-text-saffron">
                        Express Counter
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="row g-2 mt-4 text-center small">
                {[
                  ['1', 'Pick food & a break slot'],
                  ['2', 'Pay with campus UPI'],
                  ['3', 'Collect with your QR pass']
                ].map(([step, text]) => (
                  <div className="col-4" key={step}>
                    <div className="rounded-3 p-2 h-100" style={{ backgroundColor: 'rgba(255,255,255,0.09)' }}>
                      <strong className="rvu-text-saffron d-block">Step {step}</strong>
                      <span className="text-white">{text}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 mt-4 border-top border-white border-opacity-10 small rvu-text-saffron d-flex align-items-center gap-2">
                <Clock size={14} />
                <span>
                  IST Campus Time: <IstClockBadge />
                </span>
              </div>
            </div>
          </div>

          {/* Right Bootstrap 5 Card + Nav Pills Login Form */}
          <div className="col-12 col-lg-7">
            <div className="card rvu-card rounded-4 p-4 p-sm-5 shadow-lg h-100">
              <ul className="nav nav-pills nav-fill p-1 rounded-3 border mb-4" role="tablist">
                <li className="nav-item" role="presentation">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={roleTab === 'student'}
                    onClick={() => {
                      setRoleTab('student');
                      setVendorFormErr('');
                    }}
                    className={`nav-link fw-bold py-2 d-flex align-items-center justify-content-center gap-2 ${
                      roleTab === 'student' ? 'active rvu-bg-emerald' : ''
                    }`}
                  >
                    <User size={16} />
                    <span>Student Login</span>
                  </button>
                </li>
                <li className="nav-item" role="presentation">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={roleTab === 'vendor'}
                    onClick={() => {
                      setRoleTab('vendor');
                      setStudentFormErr('');
                    }}
                    className={`nav-link fw-bold py-2 d-flex align-items-center justify-content-center gap-2 ${
                      roleTab === 'vendor' ? 'active rvu-bg-coral' : ''
                    }`}
                  >
                    <ChefHat size={16} />
                    <span>Vendor Kitchen Login</span>
                  </button>
                </li>
              </ul>

              {roleTab === 'student' ? (
                <form onSubmit={handleStudentSubmit} noValidate>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <div>
                      <h2 className="h5 fw-bolder mb-0">Student Pre-Order Sign-In</h2>
                      <small className="text-body-secondary">
                        Opens the student menu, live cart and signed boarding-pass QR tickets.
                      </small>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div className="mb-3">
                    <label htmlFor="gw-student-name" className="form-label small fw-bold">
                      Full Name * (Letters, spaces, . &apos; - only)
                    </label>
                    <input
                      id="gw-student-name"
                      type="text"
                      autoComplete="name"
                      maxLength={50}
                      value={studentName}
                      onChange={(e) => {
                        setStudentName(e.target.value);
                        if (!touched.name) setTouched((p) => ({ ...p, name: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                      className={`form-control ${
                        touched.name && nameError ? 'is-invalid' : ''
                      }`}
                    />
                    {touched.name && nameError && (
                      <div className="invalid-feedback fw-semibold">{nameError}</div>
                    )}
                  </div>

                  {/* RVU USN */}
                  <div className="mb-3">
                    <label htmlFor="gw-student-usn" className="form-label small fw-bold">
                      RVU USN * (format: 1RVU XX DEPT NNN)
                    </label>
                    <input
                      id="gw-student-usn"
                      type="text"
                      maxLength={13}
                      value={studentUsn}
                      onChange={(e) => {
                        setStudentUsn(e.target.value.toUpperCase());
                        if (!touched.usn) setTouched((p) => ({ ...p, usn: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, usn: true }))}
                      className={`form-control font-monospace ${
                        touched.usn && usnError ? 'is-invalid' : ''
                      }`}
                    />
                    {touched.usn && usnError && (
                      <div className="invalid-feedback fw-semibold">{usnError}</div>
                    )}
                    <div className="form-text small">XX = batch year, DEPT = department code, NNN = roll number.</div>
                  </div>

                  {/* RVU Institutional Email */}
                  <div className="mb-4">
                    <label htmlFor="gw-student-email" className="form-label small fw-bold">
                      RVU Institutional Email * (format: username + btech + XX + @blr.rvu.edu.in)
                    </label>
                    <input
                      id="gw-student-email"
                      type="email"
                      autoComplete="email"
                      value={studentEmail}
                      onChange={(e) => {
                        setStudentEmail(e.target.value);
                        if (!touched.email) setTouched((p) => ({ ...p, email: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                      className={`form-control ${
                        touched.email && emailError ? 'is-invalid' : ''
                      }`}
                    />
                    {touched.email && emailError && (
                      <div className="invalid-feedback fw-semibold">{emailError}</div>
                    )}
                  </div>

                  {studentFormErr && (
                    <div
                      className="alert alert-danger py-2 small fw-bold"
                      role="alert"
                      aria-live="assertive"
                    >
                      {studentFormErr}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn rvu-btn-emerald w-100 py-2 rounded-3 d-flex align-items-center justify-content-center gap-2 shadow"
                  >
                    <span>Enter Student Pre-Ordering Portal</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVendorSubmit} noValidate>
                  <div className="mb-3">
                    <h2 className="h5 fw-bolder mb-0">Vendor Kitchen Terminal Login</h2>
                    <small className="text-body-secondary">
                      Opens the live KOT queue, QR pass scanner, menu stock switch and analytics.
                    </small>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="gw-vendor-canteen" className="form-label small fw-bold">
                      Select Canteen Counter *
                    </label>
                    <select
                      id="gw-vendor-canteen"
                      value={vendorCanteen}
                      onChange={(e) => {
                        setVendorCanteen(e.target.value);
                        setVendorFormErr('');
                      }}
                      className="form-select fw-semibold"
                    >
                      {Object.values(CANTEEN_META).map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                      <option value="all-admin">Campus Dining Supervisor (All 3)</option>
                    </select>
                  </div>

                  <div className="mb-4">
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <label htmlFor="gw-vendor-pin" className="form-label small fw-bold mb-0">
                        8-Character Kitchen PIN *
                      </label>
                    </div>
                    <div className="input-group">
                      <span className="input-group-text">
                        <KeyRound size={15} />
                      </span>
                      <input
                        id="gw-vendor-pin"
                        type="password"
                        autoComplete="off"
                        maxLength={PIN_LENGTH}
                        value={vendorPin}
                        onChange={(e) => {
                          setVendorPin(e.target.value);
                          if (vendorFormErr) setVendorFormErr('');
                        }}
                        placeholder="Enter the 8-character Kitchen PIN"
                        className={`form-control font-monospace ${
                          vendorFormErr ? 'is-invalid' : ''
                        }`}
                      />
                      {vendorFormErr && (
                        <div className="invalid-feedback fw-semibold">{vendorFormErr}</div>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn rvu-btn-coral w-100 py-2 rounded-3 d-flex align-items-center justify-content-center gap-2 shadow"
                  >
                    <Lock size={16} />
                    <span>Open Vendor Kitchen Terminal</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="py-3 text-center small text-body-secondary">
        RVU Eats, Campus Food Pre-Orders, Works in any modern browser
      </footer>
    </div>
  );
}

