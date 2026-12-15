# Setup variants

[designer] gpt-6-astra. Variants only. No kit code changed. The coordinator opens the owner round.

Open `index.html`. Each prototype accepts `?theme=light` or `?theme=dark`. All data is fabricated.

Compare visible step names, direct fact changes, provider ownership, and picture separation.

| Part | Files | Recommendation | Other choices |
| --- | --- | --- | --- |
| Step row | `1-step-row-a.html`, `1-step-row-b.html`, `1-step-row-c.html` | B keeps all names visible on phones. | A scrolls. C needs less height but hides names. |
| Final check | `2-final-check-a.html`, `2-final-check-b.html`, `2-final-check-c.html` | B gives each fact its own Edit action. | A groups edits. C uses columns on wide screens. |
| Waiting steps | `3-waiting-steps-a.html`, `3-waiting-steps-b.html`, `3-waiting-steps-c.html` | B puts provider details beside the steps. | A stacks details below. C puts details first. |
| Dark picture | `4-dark-picture-fill-a.html`, `4-dark-picture-fill-b.html`, `4-dark-picture-fill-c.html` | C joins the picture to the dialog surface. | A keeps surface-3. B uses surface-2. |

C uses bg-elevated. No new token is proposed. All picture options keep the original light fill.

Kit rules: Wizard, “Show each step's state”, “Open one step”, “Say why the final action waits”, and “Name what blocks a step”. Accessibility minimums, “Status labels”. Colour and theming, “Semantic tokens”. Component choice, “Interrupt with a question”.

Bends: row C omits visible state words for other steps. Final A has lines between three groups, contrary to Cards, “Separate a short list with space”. Waiting adds an external Waiting state beyond Wizard's four states. Prototype CSS proposes layout changes, not shipping showcase exceptions.

Sketches: `sketches/wizard.html` and `sketches/waiting-steps.html`. The WIP used team-setup-steps and setup-steps-card. The installed library lacks tasks/task-steps.

Evidence and check limits: `evidence/verification.json`. The kit suite has two failures. Full React verification is incomplete. Axe found no violations.
