// Student portal: about page (presentational, no props)

function AboutView() {
  return (
    <section className="container-lg py-4 mb-5 flex-grow-1 rvu-has-bottom-nav">
      <h1 className="h4 fw-bolder mb-3">About RVU Eats</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <article className="rvu-card rounded-4 p-4 h-100">
            <h2 className="h5 fw-bolder">What RVU Eats does</h2>
            <p className="mb-2">
              RVU Eats lets students pre-order food from the three campus canteens while they are
              in class or busy. Students then collect the order at a break slot, or pay a flat
              delivery fee to have it brought to their location.
            </p>
            <p className="mb-0">
              Canteen staff see the orders on a kitchen terminal during busy break times.
            </p>
          </article>
        </div>

        <div className="col-12 col-lg-5">
          <article className="rvu-card rounded-4 p-4 h-100">
            <h2 className="h5 fw-bolder">How to order</h2>
            <ol className="mb-0 ps-3">
              <li className="mb-2">Choose a canteen and add dishes to your tray.</li>
              <li className="mb-2">Pick a break slot, or choose delivery to your class or location.</li>
              <li className="mb-2">Pay, then show your pickup pass at the counter.</li>
            </ol>
          </article>
        </div>

        <div className="col-12">
          <article className="rvu-card rounded-4 p-4">
            <h2 className="h5 fw-bolder">Canteens</h2>
            <ul className="mb-0 ps-3">
              <li>MM Foods</li>
              <li>Big Mingos</li>
              <li>Hari&rsquo;s Super Sandwich</li>
            </ul>
          </article>
        </div>

        <div className="col-12">
          <article className="rvu-card rounded-4 p-4">
            <h2 className="h5 fw-bolder">About this build</h2>
            <p className="mb-0">
              RVU Eats is a prototype. Orders are saved in the browser of the device that placed
              them, and payments are simulated. A live service would need a backend for real
              payments, order storage and verification.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
