/**
 * loads and decorates the testimonials block
 * @param {Element} block The testimonials block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  if (rows.length === 0) return;

  // Create testimonials container
  const container = document.createElement('div');
  container.className = 'testimonials-container';

  // Create slides wrapper
  const slidesWrapper = document.createElement('div');
  slidesWrapper.className = 'testimonials-slides';
  slidesWrapper.setAttribute('role', 'region');
  slidesWrapper.setAttribute('aria-label', 'Customer testimonials');

  // Create navigation controls
  const controls = document.createElement('div');
  controls.className = 'testimonials-controls';
  
  const prevButton = document.createElement('button');
  prevButton.className = 'testimonials-prev';
  prevButton.setAttribute('aria-label', 'Previous testimonial');
  prevButton.innerHTML = '‹';
  
  const nextButton = document.createElement('button');
  nextButton.className = 'testimonials-next';
  nextButton.setAttribute('aria-label', 'Next testimonial');
  nextButton.innerHTML = '›';

  // Create indicators
  const indicators = document.createElement('div');
  indicators.className = 'testimonials-indicators';
  indicators.setAttribute('role', 'tablist');
  indicators.setAttribute('aria-label', 'Testimonial navigation');

  // Process each testimonial row
  rows.forEach((row, index) => {
    const testimonial = document.createElement('div');
    testimonial.className = 'testimonial-slide';
    testimonial.setAttribute('data-slide', index);
    testimonial.setAttribute('role', 'tabpanel');
    testimonial.setAttribute('aria-hidden', index !== 0);

    // Extract content from row
    const cells = [...row.children];
    let quote = '';
    let name = '';
    let title = '';
    let image = null;

    cells.forEach((cell, cellIndex) => {
      const content = cell.textContent.trim();
      const img = cell.querySelector('img');
      
      if (img) {
        image = img;
      } else if (cellIndex === 0) {
        quote = content;
      } else if (cellIndex === 1) {
        name = content;
      } else if (cellIndex === 2) {
        title = content;
      }
    });

    // Build testimonial HTML
    testimonial.innerHTML = `
      <div class="testimonial-content">
        ${image ? `<div class="testimonial-image">${image.outerHTML}</div>` : ''}
        <blockquote class="testimonial-quote">
          <p>${quote}</p>
        </blockquote>
        <div class="testimonial-author">
          <cite class="testimonial-name">${name}</cite>
          ${title ? `<span class="testimonial-title">${title}</span>` : ''}
        </div>
      </div>
    `;

    slidesWrapper.appendChild(testimonial);

    // Create indicator button
    const indicator = document.createElement('button');
    indicator.className = 'testimonial-indicator';
    indicator.setAttribute('role', 'tab');
    indicator.setAttribute('aria-selected', index === 0);
    indicator.setAttribute('aria-controls', `testimonial-${index}`);
    indicator.setAttribute('aria-label', `Go to testimonial ${index + 1}`);
    indicator.addEventListener('click', () => showSlide(index));
    indicators.appendChild(indicator);
  });

  // Assemble the carousel
  controls.appendChild(prevButton);
  controls.appendChild(nextButton);
  
  container.appendChild(slidesWrapper);
  container.appendChild(controls);
  container.appendChild(indicators);
  
  block.replaceChildren(container);

  // Carousel functionality
  let currentSlide = 0;
  const totalSlides = rows.length;
  let autoRotateInterval;

  function showSlide(slideIndex) {
    // Update current slide
    currentSlide = slideIndex;
    
    // Update slide visibility
    const slides = block.querySelectorAll('.testimonial-slide');
    const indicatorButtons = block.querySelectorAll('.testimonial-indicator');
    
    slides.forEach((slide, index) => {
      const isActive = index === slideIndex;
      slide.setAttribute('aria-hidden', !isActive);
      slide.classList.toggle('active', isActive);
    });
    
    indicatorButtons.forEach((button, index) => {
      button.setAttribute('aria-selected', index === slideIndex);
    });
  }

  function nextSlide() {
    const next = (currentSlide + 1) % totalSlides;
    showSlide(next);
  }

  function prevSlide() {
    const prev = (currentSlide - 1 + totalSlides) % totalSlides;
    showSlide(prev);
  }

  function startAutoRotate() {
    autoRotateInterval = setInterval(nextSlide, 5000); // 5 seconds
  }

  function stopAutoRotate() {
    if (autoRotateInterval) {
      clearInterval(autoRotateInterval);
      autoRotateInterval = null;
    }
  }

  // Event listeners
  nextButton.addEventListener('click', () => {
    nextSlide();
    stopAutoRotate();
    startAutoRotate();
  });

  prevButton.addEventListener('click', () => {
    prevSlide();
    stopAutoRotate();
    startAutoRotate();
  });

  // Pause auto-rotation on hover/focus
  container.addEventListener('mouseenter', stopAutoRotate);
  container.addEventListener('mouseleave', startAutoRotate);
  container.addEventListener('focusin', stopAutoRotate);
  container.addEventListener('focusout', startAutoRotate);

  // Keyboard navigation
  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
      stopAutoRotate();
      startAutoRotate();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextSlide();
      stopAutoRotate();
      startAutoRotate();
    }
  });

  // Initialize
  showSlide(0);
  if (totalSlides > 1) {
    startAutoRotate();
  }

  // Clean up on page unload
  window.addEventListener('beforeunload', stopAutoRotate);
}
