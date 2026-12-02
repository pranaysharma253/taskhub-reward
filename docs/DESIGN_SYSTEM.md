# TaskHub Design System

**Canonical UI standard for the whole product.** Applies to public pages, authentication, member dashboard, tasks, wallet, admin workspace, campaign tools, forms, tables, dialogs and future features.

Any new screen or UI change must follow this guide. Do not introduce a second visual language or one-off component styling.

## Product identity
TaskHub is a trustworthy, clear, modern task-and-reward platform. The experience should feel focused, calm, transparent and efficient—not like a casino or a product promising guaranteed earnings.

- Product name: **TaskHub**; use “TaskHub Rewards” only as a longer descriptor.
- Voice: direct, helpful, plain-language and transparent.
- Use sentence case for headings, buttons and navigation.
- Use action-led button labels: “Create task”, “Save changes”, “Approve submission”.
- Never imply simulated credits are real money, withdrawable cash or guaranteed earnings.
- Keep advertiser campaigns separate from member task workflows.

## Visual foundations

### Colour tokens
Use CSS variables in `src/app/globals.css` as the source of truth. Avoid arbitrary per-component hex values when a token exists.

| Token | Default | Purpose |
|---|---|---|
| `--bg` | `#090d16` | App background |
| `--panel` | `#111827` | Raised panels |
| `--line` | `#263244` | Borders/dividers |
| `--muted` | `#94a3b8` | Secondary text |
| `--accent` | `#8b78ff` | Primary accent |
| `--accent-strong` | `#7559f6` | Primary action |
| `--surface` | `rgba(17,24,39,.72)` | Translucent surfaces |

Semantic colours: emerald for success/approved, amber for warning/pending, rose for danger/rejected, slate for neutral/draft. Status must never be conveyed by colour alone.

### Typography
- Font: Inter, system UI, sans-serif.
- Page title: 28–36px desktop, 24–30px mobile, semibold/bold.
- Section title: 18–22px semibold.
- Card title: 15–17px semibold.
- Body: 14–16px, line-height about 1.5.
- Metadata/helper text: 12–13px muted.
- Use tabular numerals for counts, dates and money.
- Eyebrow labels may use 11–12px uppercase with tracking. Avoid unnecessary all-caps.

### Spacing, radius and elevation
Use a 4px spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- Controls: 10–12px radius, 44px minimum height.
- Cards: 16–20px radius and 16–24px padding.
- Dialogs: 16–20px radius.
- Section gap: 20–32px.
- Use restrained borders and shadows. Blur/glass is an accent, not a requirement for every surface.
- Keep radius, border weight and elevation consistent within a page.

## Buttons and controls
Use the shared classes defined in `globals.css`: `.ui-button`, `.ui-button-primary`, `.ui-button-secondary`, `.ui-button-ghost`, `.ui-button-danger`, `.ui-icon-button`, and `.ui-input`.

- **Primary:** one dominant action per region; solid accent and white text.
- **Secondary:** neutral panel and border for supporting actions.
- **Ghost:** transparent, low emphasis.
- **Danger:** destructive action only; confirm irreversible changes.
- **Icon button:** square 44px target and accessible name/tooltip.
- Disabled controls remain legible and do not show hover effects.
- Loading controls retain stable width and prevent duplicate submission.
- Do not invent one-off heights, padding, radius or font weights.
- Use semantic links for navigation and buttons for in-place actions.

## Forms and validation
- Every field has a persistent visible label; placeholders are examples only.
- Group related fields and show units (₹, minutes, etc.).
- Keep input height, padding, border, radius and focus treatment consistent.
- Validate client-side for convenience and server-side for security.
- Show concise inline errors and preserve entered values after recoverable errors.
- Explain why an action is disabled.
- Distinguish saving a draft from publishing/activating it.

## Cards, tables and data
- Cards share a common surface, border, radius and padding.
- Keep title, description, metadata and actions in predictable positions.
- Use tables for dense comparable data; convert to stacked rows/cards on narrow screens.
- Right-align numeric columns and use tabular numerals.
- Provide loading, empty, error and success states for every data-driven panel.
- Empty states should explain the next useful action.
- Avoid charts that do not help a user make a decision.

## Layout and responsive behavior
Mobile-first; support 320px and wider.
- Breakpoints: small <640px, medium 640–1023px, large ≥1024px.
- Align page gutters and use a consistent content max-width.
- Mobile: one column, comfortable tap targets, no clipped controls.
- Tablet: use two columns only when each remains usable.
- Desktop: stable grids and consistent navigation.
- Never hide essential content to fix overflow.
- Test long names/emails, empty states and narrow viewports.
- Respect safe areas and `prefers-reduced-motion`.

## Navigation and page architecture
- Distinguish global navigation, local tabs and in-page actions.
- Selected navigation has a visible selected state and accessible semantics.
- Distinct operational areas belong in separate routes or tabs, not one continuous page.
- When switching sections, show only the selected panel; do not append unrelated sections below it.
- Campaign management is its own dedicated area, separate from task management.
- Hiding a control is not authorization; enforce permissions on the server.

## Feedback and accessibility
Every interactive feature must provide loading, empty, error, success and disabled states as appropriate.
- Use semantic HTML and a logical heading hierarchy.
- All actions work by keyboard and show a visible focus ring.
- Icon-only controls need accessible names.
- Tabs use tablist/tab/tabpanel roles and selected state.
- Associate labels with inputs.
- Maintain readable contrast; do not rely on colour alone.
- Respect reduced-motion settings and do not trap keyboard users.

## Trust, privacy and rewards
- Label prototype rewards and ledger entries as **simulated credits**.
- Never describe prototype balances as cash, income, deposits or withdrawable funds.
- Explain eligibility, evidence requirements, review state and reward conditions.
- Avoid exposing sensitive identifiers unnecessarily.
- Admin data and actions must be protected by server-side authorization.
- Record meaningful administrative actions in the audit log.

## Iconography and imagery
- Use Lucide icons consistently: typically 16–20px in controls and 20–24px for section identifiers.
- Do not mix emoji, unrelated icon libraries or decorative glyphs into navigation.
- Icons support text and never replace accessible labels.
- Use imagery only when it improves task comprehension.

## Content and microcopy
- Use plain English and define unfamiliar workflow/financial terms.
- Format money in INR where relevant and dates in the user's locale.
- Use precise states: Draft, Active, Paused, Archived, Pending review, Approved, Rejected.
- Error messages explain what happened and how to recover.
- Do not promise approval, earnings or withdrawals.

## Admin workspace structure
The admin workspace has five separate panels:
1. **Task management:** create, edit, activate, pause and archive tasks.
2. **Submission review:** inspect evidence and approve/reject submissions.
3. **Member management:** search members and inspect individual task progress, pending work, approved work and simulated reward ledger.
4. **Audit history:** see who performed administrative actions, what changed and when.
5. **Campaigns:** manage advertiser/campaign drafts in a dedicated section separate from tasks.

Only the selected panel should be rendered. Campaign tools must never appear as a continuation of the task manager.

## Design review checklist
Before merging UI changes:
- [ ] Uses TaskHub colour and typography tokens.
- [ ] Uses approved button, input and card variants.
- [ ] No inconsistent one-off button sizes or radii.
- [ ] Works at 320px, 375px, 768px, 1024px and 1440px.
- [ ] No horizontal overflow or clipped actions.
- [ ] Keyboard focus, labels and accessible names work.
- [ ] Loading, empty, error and success states are handled.
- [ ] Long content and narrow screens are handled.
- [ ] Admin authorization remains server-enforced.
- [ ] Reward copy accurately identifies simulated credits.
- [ ] Campaign tools remain separate from task tools.
- [ ] Existing routes, data contracts and app structure are preserved unless explicitly approved.

**Enforcement:** This is the canonical TaskHub design guide. Update tokens and components together when the system intentionally changes. All future UI must follow this guide; do not create a competing design system.


## Task access and wallet gating
- Member task catalogue content is hidden when the member simulated-credit ledger balance is zero or negative.
- The task API returns no task details while locked, and the submission API independently enforces the same balance check. Client-side hiding alone is never a security boundary.
- Admin task management and admin review APIs remain separate and must not inherit member wallet gating.
- Wallet balance and task rewards are simulated credits only. Do not add real-money deposit, payment collection, or cash-withdrawal behavior to this prototype.
- Dashboard task previews must not leak task names, descriptions, or evidence controls while the member is locked.

## Shared action styling
- Use `.ui-button` with exactly one semantic variant for all action links and buttons: primary, secondary, ghost or danger.
- Use `.ui-icon-button` for icon-only actions and provide an accessible label.
- Do not create page-specific button padding, height, radius or font-weight values. The shared CSS tokens own geometry.


## React effect lint rule
- For initial data loading, start the asynchronous request inside the effect and update component state from the request's promise callbacks after checking cancellation. Do not call a helper that synchronously sets loading/error state directly from the effect body.
