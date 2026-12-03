# RVU Eats
### Campus Food Pre-Ordering & Kitchen Operations Platform

RVU Eats is a browser-based campus food pre-ordering prototype for **RV University, Bengaluru**. It connects students with three campus food counters—**MM Foods, Big Mingos, and Hari’s Super Sandwich**—through a student ordering experience and a dedicated kitchen operations terminal.

The project demonstrates an end-to-end campus ordering workflow: browse menus, customise items, select a pickup or delivery option and break slot, complete a simulated checkout, and track the resulting kitchen ticket through to completion.

> **Project status:** Academic prototype / demonstration build. It is not a production ordering or payment service.

---

## Table of Contents
- [Project at a Glance](#project-at-a-glance)
- [Key Features](#key-features)
- [User Workflows](#user-workflows)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Run Locally](#run-locally)
- [Demonstration Guide](#demonstration-guide)
- [Data, Synchronisation and Security](#data-synchronisation-and-security)
- [Known Limitations](#known-limitations)
- [Future Scope](#future-scope)

## Project at a Glance

| Area | Description |
|---|---|
| Student experience | Campus menu discovery, cart management, checkout, order history and pickup pass |
| Vendor experience | Canteen-specific kitchen queue, ticket status management, menu availability and price controls |
| Campus operations | Break-slot capacity, preparation-time checks, collection points and delivery selection |
| Demonstration support | IST-based operating rules, adjustable demo clock and persistent browser demo data |
| Deployment model | Static front end served locally or from a static web host |

## Key Features

### Student Portal
- Student access form with validation for name, RVU USN and institutional email format.
- Menu browsing across the three participating canteens.
- Search and menu filters, including dietary/category refinements.
- Item customisation and quantity controls.
- Cart and checkout summary with applicable delivery fee.
- Pickup or delivery selection, including delivery-location validation.
- Break-slot availability based on configured capacity, current orders and preparation time.
- Simulated UPI checkout flow with a time-limited payment session.
- Order history, order lookup, cancellation/reorder actions where permitted, and QR pickup pass.

### Kitchen / Vendor Terminal
- Canteen-specific vendor access, with a supervisor view for all participating counters.
- Live, slot-sorted kitchen ticket queue.
- Ticket status updates and order handling.
- Menu price editing and stock availability controls.
- Completed, cancelled and rejected ticket archive with search/filter and pagination.
- Optional queue notification sound.
- Kitchen views designed to support busy break-time order handling.

### Shared Application Behaviour
- Light and dark theme support.
- Browser-based persistence for menu, orders, cart and preferences.
- Cross-tab updates using browser storage events and `BroadcastChannel` where supported.
- IST-aware operating hours, holidays, break slots and order cut-off logic.
- Demo clock shortcut for presenting time-dependent scenarios.

## User Workflows

### 1. Student ordering
1. Open the application and select the student access tab.
2. Enter a name, RVU USN and institutional email in the accepted formats.
3. Browse the available canteen menus and add dishes to the tray.
4. Customise items and review quantities and the bill.
5. Select a break slot and choose pickup or delivery.
6. Complete the simulated UPI confirmation step.
7. Open the Orders area to review the order and its QR pickup pass.

### 2. Kitchen operations
1. Select a canteen (or the campus supervisor option) on the vendor access tab.
2. Enter the relevant kitchen PIN.
3. Review incoming tickets in the kitchen queue.
4. Update ticket statuses as preparation progresses.
5. Use menu controls to update item prices or mark items in/out of stock.
6. Review past tickets in the archive.

**Access note:** Kitchen PINs are not published in this repository. Obtain demonstration credentials directly from the project team.

## Technology Stack

| Technology | Role |
|---|---|
| HTML5 | Application entry point and page structure |
| CSS3 | Application styling, responsive layout and themes |
| JavaScript (ES6+) | Configuration, validation, business rules and browser storage |
| React 18 (UMD) | Component-based user interface |
| Babel Standalone | In-browser JSX transformation |
| Bootstrap 5.3 | Responsive layout and interface utilities |
| Lucide | Interface iconography |

The current build loads its front-end libraries from public CDNs and does not require a Node.js build step.

## Repository Structure

```text
rvu-eats/
├── index.html                 # Application entry point and CDN dependencies
├── rvu-eats.html              # Additional standalone HTML build/artifact
├── DESIGN.md                  # Design notes and implementation context
├── download-libs.ps1          # PowerShell helper for downloading libraries
├── src/
│   ├── app.jsx                # Main application state and orchestration
│   ├── auth.jsx               # Student/vendor authentication helpers
│   ├── config.js              # Constants, menu seed data and campus rules
│   ├── gateway.jsx            # Student and vendor access gateway
│   ├── components.jsx         # Shared UI components and dialogs
│   ├── student-menu.jsx       # Student menu browsing
│   ├── student-tray.jsx       # Cart, customisation and checkout interface
│   ├── student-orders.jsx     # Student order history and pickup pass
│   ├── student-dialogs.jsx    # Student-facing dialogs and modals
│   ├── student-about.jsx      # About and project information view
│   ├── vendor.jsx             # Kitchen terminal and vendor orchestration
│   ├── vendor-queue.jsx       # Kitchen ticket queue
│   ├── vendor-tabs.jsx        # Vendor menu and archive tabs
│   ├── utils.js               # Storage, order merge, IST and QR utilities
│   ├── styles.css             # Global application styles
│   └── images/                # Menu and interface image assets
└── docs/
    └── WIREFRAMES.md          # Interface wireframes and screen planning
```

## Run Locally

### Requirements
- A modern desktop or mobile browser.
- Internet access on first load to retrieve the CDN-hosted libraries.
- Python 3 (for the simple local web server), or another static file server.

### Start the application
1. Download or clone this repository.
2. Open a terminal in the project root (the folder containing `index.html`).
3. Start a local HTTP server:

   ```bash
   python -m http.server 8000
   ```

4. Open [http://localhost:8000](http://localhost:8000) in your browser.

Serve the project over HTTP rather than opening `index.html` directly, because the application is split across multiple source files.

## Demonstration Guide

For a clear jury walkthrough, demonstrate both sides of the system:

1. **Student access:** Show the student form and its input validation.
2. **Menu discovery:** Browse the three canteens, search/filter the menu and customise a dish.
3. **Checkout logic:** Show the cart total, pickup/delivery choice and break-slot availability.
4. **Order creation:** Complete the simulated payment confirmation and show the generated order and QR pass.
5. **Kitchen workflow:** Open the vendor terminal and demonstrate the incoming ticket queue and status progression.
6. **Vendor controls:** Change an item's availability or price, then show the archive.
7. **Time rules:** If needed, use the demo clock shortcut to demonstrate time-dependent operating and slot behaviour.

**Demo clock:** Press `Alt + Shift + T` while the application is open to set a simulated IST time on that browser. Leave the input blank to return to the real clock. This changes the demo clock on the current device only.

For a meaningful end-to-end demonstration, use the same browser profile/device for student and vendor views, or explain that this build stores data locally rather than on a shared server.

## Data, Synchronisation and Security

- The application stores its demo menu, orders, cart and preferences in browser storage.
- Cross-tab communication can update views opened in the same browser environment. This is not server-side, multi-device synchronisation.
- Student details are format-validated by the client; there is no institutional identity-provider integration.
- Vendor PIN verification is implemented in the browser using salted PBKDF2-SHA256 hashes. Client-side verification is suitable only for this prototype and must not be treated as production authentication.
- The UPI flow is a simulation. The generated payment URI uses a demo-only payee address and the confirmation action is not connected to a bank, payment gateway or payment verification service.
- The QR pass uses a client-side hash for demonstration and is not a cryptographically secure, server-verified ticket.

Do not use real student credentials, payment details or confidential operational data in a public demonstration.

## Known Limitations

1. **No backend:** There is no application server or central database.
2. **Device-local data:** Orders and menu changes are stored in the browser. Separate devices do not share a common order database or live inventory.
3. **Simulated payment:** No actual money is transferred and no payment provider verifies transactions.
4. **Prototype authentication:** Student identity is not verified against university records; vendor PIN checks run client-side.
5. **Client-side trust boundary:** Browser storage and JavaScript can be inspected or modified by a user.
6. **Demo QR security:** The QR signature is not a substitute for server-side signing and verification.
7. **CDN dependency:** React, Babel, Bootstrap and icon libraries are loaded from external CDNs; internet access is required to load them.
8. **Production readiness:** Deployment, monitoring, privacy controls, server-side validation, secure secrets management and operational support have not been implemented as a production service.

## Future Scope

- Introduce a secure backend and central database for users, menus, inventory and orders.
- Integrate university identity verification and role-based server-side access control.
- Connect a recognised payment gateway with verified payment callbacks and refunds.
- Add server-generated, cryptographically signed QR passes and counter-side verification.
- Implement real-time multi-device kitchen updates and inventory synchronisation.
- Add vendor reporting, operational analytics and administrative audit logs.
- Add automated tests, deployment workflows and production monitoring.

---

**RVU Eats — Academic prototype for demonstrating a campus food pre-ordering workflow.**
