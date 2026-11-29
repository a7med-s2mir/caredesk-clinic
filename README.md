# CareDesk

A clinic management system that runs in the browser. Built by **Ahmad Samir**.

> Demo / personal project. "CareDesk Family Clinic" is fictional and all data is made up. Not client work.

**Live demo:** https://a7med-s2mir.github.io/caredesk-clinic/

![Dashboard](screenshot.svg)

## Modules
- **Appointments**: book visits with rules (doctor working days, clinic hours 09:00 to 17:00, no doctor or patient double booking), cancel, or complete a visit.
- **Completing a visit** creates the bill (consultation, services, medicines) and reduces pharmacy stock. If stock is short, nothing changes.
- **Patients**: search, add, visit history.
- **Doctors**: schedule, fees, completed visits and income.
- **Billing**: bills, payment status, printable bill.
- **Pharmacy**: stock, low-stock alerts, restock.
- **Dashboard**: KPIs with count-up, animated chart, today's schedule, alerts.

Dark mode, responsive, saved in `localStorage`, reset button.

## Code
`core.js` holds all the rules as pure functions (10 tests in `core.test.js`, run `node --test`). `data.js` builds the seed data, `app.js` the interface (DOM built with `createElement`, no data injected as HTML).
