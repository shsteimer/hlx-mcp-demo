# Testimonials Carousel Block Plan

## Source
- Issue: https://github.com/shsteimer/hlx-mcp-demo/issues/3

## Block Definition
- Working name: `testimonials-carousel`
- Location: `blocks/testimonials-carousel`
- Assets: `testimonials-carousel.js`, `testimonials-carousel.css`
- Lifecycle: eager decoration for first slide; lazy loading of assets beyond viewport via `loadCSS` if needed.

## Authoring Model
Content authored as a default table with one row per testimonial and the following columns:
1. **Image** (required): asset path or absolute URL; alt text pulled from sibling paragraph (authors should use standard image element).
2. **Quote** (required): rich text paragraph(s) for testimonial message.
3. **Attribution** (required): person name; allow `<br>` for multi-line if needed.
4. **Title / Affiliation** (required): job title and/or company.
5. **CTA Link** (optional): anchor pointing to case study or profile. Use descriptive link text; omit column when not needed.

Authoring guidance:
- Each testimonial is a single row; rows are ordered as display order.
- Omit column 5 entirely to render slides without links.
- Recommended image aspect ratio 1:1; use square headshots or logos.

## Desired Experience & Requirements
- Auto-advancing carousel every 6 seconds; pause rotation on hover or focus within block.
- Provide previous/next controls and pagination dots for keyboard navigation.
- Only one slide visible at a time; others hidden with `aria-hidden` and `inert`.
- Reduce layout shift by reserving height with CSS aspect ratio or `min-height`.
- Ensure focus trap does not interfere with page navigation; allow tabbing to controls and link inside active slide only.

## Technical Approach
### DOM Transformation
- Convert authored table to semantic structure: container (`div.testimonials-carousel`), `div.carousel-track` holding `article.testimonial-slide` elements.
- For each row:
  - Wrap quote in `<blockquote>` with `<p>` children.
  - Combine name and title into `<footer><p><strong>{name}</strong><span>{title}</span></p></footer>`.
  - Optional link appended as `<a class="testimonial-link">` inside footer.
  - Image becomes `<figure>` with `<img>` and `<figcaption>` when attribution exists; otherwise alt text only.

### State & Interaction (pseudo-code)
```js
const slides = [...track.children];
let index = 0;
let timer = window.setInterval(next, 6000);

function goTo(i) {
  index = (i + slides.length) % slides.length;
  updateSlides();
}

function next() { goTo(index + 1); }
function prev() { goTo(index - 1); }
```
- Use `matchMedia('(prefers-reduced-motion: reduce)')` to disable auto-rotation when users request reduced motion.
- Attach `mouseenter`, `focusin`, `mouseleave`, `focusout` listeners to pause/resume interval.
- Implement keyboard handlers: `Space`/`Enter` on pagination buttons; arrow keys on container to move between slides.

### Accessibility Considerations
- Add `role="region"` with `aria-label="Customer testimonials"` on block.
- Use `aria-live="polite"` or update `aria-current="true"` on active pagination button.
- Ensure inactive slides have `tabindex="-1"` and `aria-hidden="true"`.
- Provide `aria-controls` linking controls to track.

### Styling Strategy
- Mobile-first layout stacking image above quote; switch to side-by-side (`flex` or `grid`) ≥600px.
- Use CSS custom properties for spacing and colors; follow existing design tokens if available.
- Animate transitions with `transform: translateX()` on track; fallback to fade when reduced motion.
- Include pagination dot styling and focus rings consistent with site.

### Integration & Utilities
- Reuse helper utilities from `scripts/scripts.js` if applicable (e.g., `loadCSS`, `decorateButtons`).
- Keep JS under ~2 KB; avoid external dependencies.
- Consider hooking into lazy phase by loading block CSS via `<link rel="stylesheet">` inserted by JS when block enters viewport (if heavier styling needed).

## Testing Strategy
- Validate keyboard navigation order and pause/resume behavior.
- Verify carousel renders with only required columns, with/without CTA link, and with a missing image (fallback styling).
- Test responsiveness at 375px, 768px, 1200px.
- Run `npm run lint` to ensure compliance.

## Open Questions
- Should pagination dots display testimonial author names as accessible labels? (Plan assumes yes by setting `aria-label` from name.)
- Confirm desired auto-rotation speed with stakeholders (default 6s but configurable via metadata?).

## References
- Edge Delivery documentation: https://www.aem.live/docs/exploring-blocks
- Edge Delivery accessibility guidance: https://www.aem.live/docs/davidsmodel
- Block collection examples:
  - Carousel block: https://github.com/adobe/aem-block-collection/tree/main/blocks/carousel
  - Quote block (for blockquote patterns): https://github.com/adobe/aem-block-collection/tree/main/blocks/blockquote
  - Testimonials block inspiration: https://github.com/adobe/aem-block-collection/tree/main/blocks/testimonials
- Universal Editor block instrumentation (for future-proofing): https://www.aem.live/developer/universal-editor-blocks
