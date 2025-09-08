import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Formats a date string into a readable format
 * @param {string} dateString - ISO date string or YYYY-MM-DD format
 * @returns {string} Formatted date string
 */
function formatDate(dateString) {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch (error) {
    return dateString; // Return original if parsing fails
  }
}

/**
 * Creates a blog post card element
 * @param {Object} post - Blog post data
 * @returns {HTMLElement} Card element
 */
function createPostCard(post) {
  const li = document.createElement('li');
  li.className = 'blog-list-card';

  // Create image container if image exists
  if (post.image) {
    const imageDiv = document.createElement('div');
    imageDiv.className = 'blog-list-card-image';

    const picture = createOptimizedPicture(post.image, post.title || '', false, [{ width: '750' }]);
    imageDiv.appendChild(picture);
    li.appendChild(imageDiv);
  }

  // Create card body
  const bodyDiv = document.createElement('div');
  bodyDiv.className = 'blog-list-card-body';

  // Title (linked to post)
  if (post.title && post.path) {
    const titleElement = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = post.path;
    titleLink.textContent = post.title;
    titleElement.appendChild(titleLink);
    bodyDiv.appendChild(titleElement);
  }

  // Description
  if (post.description) {
    const descriptionElement = document.createElement('p');
    descriptionElement.textContent = post.description;
    bodyDiv.appendChild(descriptionElement);
  }

  // Byline (author and date)
  if (post.author || post.date) {
    const bylineElement = document.createElement('p');
    bylineElement.className = 'blog-list-byline';

    const bylineParts = [];
    if (post.author) bylineParts.push(`By ${post.author}`);
    if (post.date) bylineParts.push(formatDate(post.date));

    bylineElement.textContent = bylineParts.join(' • ');
    bodyDiv.appendChild(bylineElement);
  }

  li.appendChild(bodyDiv);
  return li;
}

/**
 * Creates pagination controls
 * @param {number} currentOffset - Current offset
 * @param {number} limit - Items per page
 * @param {number} totalItems - Total number of items
 * @returns {HTMLElement} Pagination element
 */
function createPagination(currentOffset, limit, totalItems) {
  const paginationDiv = document.createElement('div');
  paginationDiv.className = 'blog-list-pagination';

  const currentPage = Math.floor(currentOffset / limit) + 1;
  const totalPages = Math.ceil(totalItems / limit);

  // Previous button
  if (currentOffset > 0) {
    const prevButton = document.createElement('a');
    prevButton.href = `?limit=${limit}&offset=${Math.max(0, currentOffset - limit)}`;
    prevButton.textContent = '← Previous';
    prevButton.className = 'blog-list-pagination-prev';
    paginationDiv.appendChild(prevButton);
  }

  // Page info
  const pageInfo = document.createElement('span');
  pageInfo.className = 'blog-list-pagination-info';
  pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  paginationDiv.appendChild(pageInfo);

  // Next button
  if (currentOffset + limit < totalItems) {
    const nextButton = document.createElement('a');
    nextButton.href = `?limit=${limit}&offset=${currentOffset + limit}`;
    nextButton.textContent = 'Next →';
    nextButton.className = 'blog-list-pagination-next';
    paginationDiv.appendChild(nextButton);
  }

  return paginationDiv;
}

/**
 * Loads and decorates the blog list block
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  // Get pagination parameters from URL
  const params = new URLSearchParams(window.location.search);
  const limit = Number(params.get('limit') || 12);
  const offset = Number(params.get('offset') || 0);

  try {
    // Fetch blog posts from query index
    const response = await fetch(`/query-index.json?limit=${limit}&offset=${offset}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const posts = data.data || [];

    // Filter posts to only include blog posts (path starts with /blog/)
    const blogPosts = posts.filter((post) => post.path && post.path.startsWith('/blog/') && post.path !== '/blog/');

    // Sort by date descending (most recent first)
    blogPosts.sort((a, b) => {
      const dateA = new Date(a.date || 0);
      const dateB = new Date(b.date || 0);
      return dateB - dateA;
    });

    // Create the list container
    const ul = document.createElement('ul');
    ul.className = 'blog-list-container';

    // Create cards for each post
    blogPosts.forEach((post, index) => {
      const card = createPostCard(post);

      // Add featured class to the first post
      if (index === 0) {
        card.classList.add('featured');

        // Set background image for featured post
        if (post.image) {
          card.style.backgroundImage = `url(${post.image})`;
        }
      }

      ul.appendChild(card);
    });

    // Clear the block and add the list
    block.textContent = '';
    block.appendChild(ul);

    // Add pagination if there are more posts
    // Note: This is a simplified pagination that assumes we have more posts
    // In a real implementation, you might want to fetch total count separately
    if (blogPosts.length === limit || offset > 0) {
      const totalEstimate = offset + blogPosts.length + (blogPosts.length === limit ? 1 : 0);
      const pagination = createPagination(offset, limit, totalEstimate);
      block.appendChild(pagination);
    }

    // Add empty state if no posts found
    if (blogPosts.length === 0) {
      const emptyState = document.createElement('p');
      emptyState.className = 'blog-list-empty';
      emptyState.textContent = 'No blog posts found.';
      block.appendChild(emptyState);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error loading blog posts:', error);

    // Show error state
    const errorState = document.createElement('p');
    errorState.className = 'blog-list-error';
    errorState.textContent = 'Unable to load blog posts. Please try again later.';
    block.textContent = '';
    block.appendChild(errorState);
  }
}
