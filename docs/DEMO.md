# IncidentDesk demo walkthrough

This short walkthrough demonstrates the main responder workflow. Run the app using the setup instructions in the [README](../README.md), then open <http://localhost:5173>.

1. Register a responder account from the sign-in screen. Public registration creates a responder role.
2. Choose **New incident** and create an incident with a title, affected service, severity, and description.
3. Open the incident and add an investigation note in **Timeline**.
4. Document the root cause and impact in **Root cause**. A root cause summary is required before moving the incident to **IDENTIFIED**.
5. Move the incident through **INVESTIGATING**, **IDENTIFIED**, **MITIGATED**, and **RESOLVED**, adding a note for each required transition. The status history appears in the timeline.
6. Add a corrective action item with an owner and due date, then open **Postmortem** and download the generated Markdown report.

Admin-only analytics are available at **Analytics** after an operator provisions an admin account as described in the README. The automated backend workflow suite covers this lifecycle, role protections, audit history, and report generation.
