# Testimonials Carousel Block - Implementation Plan

## Overview

Create an auto-rotating testimonials carousel for the homepage featuring customer testimonials. Each slide displays an image, quote, attribution (person + job title), and optional link.

**Issue:** [#3 - Testimonials Carousel Block](https://github.com/shsteimer/hlx-mcp-demo/issues/3)

## Content Structure

### Authoring Format

Authors will create testimonials using a table structure in their document. Each row represents one testimonial slide:

```
| Testimonials |
|---|
| ![Jane Doe](/images/jane-doe.jpg) | "This product transformed our workflow. We've seen a 40% increase in productivity." | Jane Doe, CTO at TechCorp | https://techcorp.example.com |
| ![John Smith](/images/john-smith.jpg) | "Outstanding service and support. The team went above and beyond." | John Smith, Director of Engineering at InnovateCo | |
| ![Acme Corp Logo](/images/acme-logo.png) | "Best investment we made this year." | Sarah Johnson, VP of Operations at Acme Corp | https://acme.example.com |
```

### Expected DOM Structure (Before Decoration)

After the AEM backend processes the content, the block will receive:

```html
<div class="testimonials">
  <div>
    <div><picture>...</picture></div>
    <div><p>"Quote text here..."</p></div>
    <div><p>Person Name, Job Title at Company</p></div>
    <div><p><a href="...">https://...</a></p></div>
  </div>
  <div>
    <!-- Additional rows for each testimonial -->
  </div>
</div>
```

**Note:** The fourth column (link) is optional - authors may leave it empty.

## Technical Implementation

### Architecture Approach

Build upon the proven patterns from the [AEM Block Collection Carousel](https://github.com/adobe/aem-block-collection/tree/main/blocks/carousel), adapted for testimonials-specific requirements:

1. **Auto-rotation** - Unlike the reference carousel, add automatic slide advancement
2. **Simplified layout** - Testimonials use a centered, overlay-free design
3. **Accessibility-first** - Pause on hover/focus, respect `prefers-reduced-motion`
4. **Responsive** - Mobile-first approach using flexbox

### Key Implementation Steps

#### 1. DOM Transformation (`testimonials.js`)

**Reference:** [Block decoration pattern](https://www.aem.live/developer/markup-sections-blocks)

```javascript
export default async function decorate(block) {
  // 1. Set up carousel structure
  const slidesWrapper = document.createElement('ul');
  slidesWrapper.classList.add('testimonials-slides');

  // 2. Transform each row into a slide
  const rows = block.querySelectorAll(':scope > div');
  rows.forEach((row, idx) => {
    const slide = createSlide(row, idx);
    slidesWrapper.append(slide);
  });

  // 3. Add navigation UI (indicators, prev/next)
  // 4. Initialize auto-rotation
  // 5. Bind event listeners
}
```

**Slide structure transformation:**
- Column 0: Image → `.testimonials-image`
- Column 1: Quote → `.testimonials-quote`
- Column 2: Attribution → `.testimonials-attribution`
- Column 3: Link (optional) → wrapped around entire slide or as CTA

#### 2. Auto-Rotation Logic

**Key considerations:**
- Default interval: 5000ms (5 seconds) - balancing readability with engagement
- Pause conditions:
  - User hovers over carousel
  - Keyboard focus within carousel
  - User manually navigates (pause for 10s, then resume)
  - `prefers-reduced-motion: reduce` media query (disable entirely)

```javascript
function startAutoRotation(block, interval = 5000) {
  // Check for reduced motion preference
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return setInterval(() => {
    const currentSlide = parseInt(block.dataset.activeSlide, 10);
    showSlide(block, currentSlide + 1);
  }, interval);
}
```

**Reference patterns:**
- IntersectionObserver from carousel.js for tracking visible slide
- Use `clearInterval`/`setTimeout` for pause/resume behavior

#### 3. Navigation Components

**Slide indicators:**
- Dots below carousel showing total slides and current position
- Clickable for direct navigation
- ARIA labels: "Show slide X of Y"

**Prev/Next buttons:**
- Positioned on sides (desktop) or below (mobile)
- ARIA labels: "Previous testimonial", "Next testimonial"
- SVG arrow icons (not CSS borders for better control)

**Keyboard navigation:**
- Left/Right arrows to navigate
- Tab to focus on links within slides
- Space/Enter on indicators to jump to slide

#### 4. Accessibility Features

**ARIA attributes:**
```javascript
block.setAttribute('role', 'region');
block.setAttribute('aria-roledescription', 'Testimonials Carousel');
block.setAttribute('aria-live', 'polite'); // Announces slide changes

slide.setAttribute('aria-hidden', isVisible ? 'false' : 'true');
slide.setAttribute('role', 'group');
slide.setAttribute('aria-label', `Testimonial ${idx + 1} of ${total}`);
```

**Focus management:**
- Links in hidden slides get `tabindex="-1"`
- Active slide links are keyboard accessible
- Respect focus within carousel (pause rotation)

**Reduced motion:**
```css
@media (prefers-reduced-motion: reduce) {
  .testimonials-slides {
    scroll-behavior: auto;
  }
}
```

#### 5. Styling (`testimonials.css`)

**Layout approach:**

```css
.testimonials {
  /* Center-focused, card-like design */
}

.testimonials-slides {
  display: flex;
  scroll-snap-type: x mandatory;
  overflow-x: scroll;
  scroll-behavior: smooth;
  scrollbar-width: none; /* Hide scrollbar */
}

.testimonials-slide {
  flex: 0 0 100%;
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  min-height: 400px; /* Prevent layout shift */
}
```

**Mobile-first responsive breakpoints:**
- < 600px: Stack vertically, image above quote
- 600px - 900px: Larger quote text, side navigation
- \> 900px: Max-width container, optimize image size

**Visual design notes:**
- Image: Circular crop for people, square for logos (use CSS or create variants)
- Quote: Typographic quotes, larger font size, centered
- Attribution: Smaller, muted text below quote
- Optional link: Subtle CTA button or text link

#### 6. Image Optimization

Use `createOptimizedPicture` from `aem.js`:

```javascript
import { createOptimizedPicture } from '../../scripts/aem.js';

// In decoration:
const img = column.querySelector('img');
const picture = createOptimizedPicture(img.src, img.alt, false, [
  { media: '(min-width: 600px)', width: '400' },
  { width: '300' }
]);
```

**Image considerations:**
- Circular crop: Apply via CSS `border-radius: 50%` on container
- Aspect ratio: Use `aspect-ratio: 1/1` to prevent CLS
- Loading: First slide eager, others lazy

### Performance Considerations

**Lazy loading:**
- First slide loads eagerly (visible at LCP)
- Subsequent slides lazy-load
- Prefetch next slide on rotation/interaction

**Bundle size:**
- No external dependencies (vanilla JS only)
- Estimated: ~3-4KB JS (minified), ~2-3KB CSS
- Auto-rotation timer is lightweight

**Core Web Vitals:**
- **LCP:** Optimize first slide image, avoid layout shift with fixed heights
- **CLS:** Reserve space for carousel, use `aspect-ratio`
- **FID:** Debounce manual navigation to prevent rapid clicking issues

**Reference:** [Keeping it 100](https://www.aem.live/developer/keeping-it-100)

### Error Handling & Edge Cases

1. **Empty/single testimonial:** Hide navigation, disable rotation
2. **Missing image:** Show placeholder or initials
3. **Missing quote:** Log warning, skip slide (or show attribution only)
4. **Malformed link:** Parse gracefully, make entire slide clickable vs. separate CTA
5. **Long content:** Set `max-width` on quote text, handle overflow
6. **Variable heights:** Use CSS Grid or flex with `align-items: center` to handle different content lengths

### Testing Checklist

- [ ] Auto-rotation starts on page load
- [ ] Auto-rotation pauses on hover
- [ ] Auto-rotation pauses on keyboard focus
- [ ] Auto-rotation respects `prefers-reduced-motion`
- [ ] Manual navigation (prev/next/indicators) works
- [ ] Keyboard navigation (arrows, tab) works
- [ ] Slides loop (last → first, first → last)
- [ ] Only one slide visible at a time
- [ ] Images load progressively (first eager, rest lazy)
- [ ] Screen reader announces slides correctly
- [ ] Links in inactive slides are not keyboard accessible
- [ ] Responsive design works at all breakpoints
- [ ] No layout shift during slide transitions
- [ ] No console errors with missing optional fields

### Block Variations (Future)

Consider supporting block options for flexibility:

- `Testimonials (no-autoplay)` - Manual navigation only
- `Testimonials (fast)` - 3s rotation interval
- `Testimonials (centered)` - Different layout style

## References

### Documentation
- [AEM Block Collection - Carousel](https://github.com/adobe/aem-block-collection/tree/main/blocks/carousel) - Primary reference implementation
- [Block Markup Structure](https://www.aem.live/developer/markup-sections-blocks) - Understanding block decoration
- [Keeping it 100](https://www.aem.live/developer/keeping-it-100) - Performance best practices
- [David's Model](https://www.aem.live/docs/davidsmodel) - Authoring principles

### Web Standards
- [ARIA Authoring Practices - Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) - Accessibility patterns
- [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) - Respecting user preferences
- [Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API) - Tracking visible slides

### Existing Project Patterns
- `blocks/cards/cards.js` - Row transformation pattern
- `blocks/hero/hero.js` - Image handling patterns (if applicable)
- `scripts/aem.js` - `createOptimizedPicture` utility

## Implementation Timeline Estimate

1. **Setup & DOM transformation:** 1-2 hours
2. **Navigation UI & events:** 2-3 hours
3. **Auto-rotation logic:** 1-2 hours
4. **Styling & responsive design:** 2-3 hours
5. **Accessibility & testing:** 2-3 hours
6. **Polish & edge cases:** 1-2 hours

**Total:** 9-15 hours (depending on complexity of design requirements)

## Success Criteria

- ✅ Auto-rotating carousel with 5-second intervals
- ✅ Each slide displays image, quote, attribution, and optional link
- ✅ Manual navigation via prev/next buttons and slide indicators
- ✅ Keyboard accessible and screen reader friendly
- ✅ Respects `prefers-reduced-motion` user preference
- ✅ Pauses on hover and keyboard focus
- ✅ Responsive design across mobile, tablet, desktop
- ✅ No negative impact on Core Web Vitals
- ✅ Passes linting (ESLint, Stylelint)
- ✅ Gracefully handles edge cases (single slide, missing fields)

---

**Plan Status:** Ready for review and approval
**Next Step:** Await feedback, then proceed with implementation on a new branch
