// Fixed clock: Friday 20 Nov 2026, 15:00 local time. Runs before the app.
(() => {
  const RealDate = Date;
  const NOW = new RealDate(2026, 10, 20, 15, 0, 0).getTime();
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(NOW); }
    static now() { return NOW; }
  }
  window.Date = FakeDate;
})();
