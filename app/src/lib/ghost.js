const GhostAdminAPI = require('@tryghost/admin-api');
const { marked } = require('marked');

/**
 * Create a Ghost Admin API client for a magazine.
 * Expects magazine.ghost_url and magazine.ghost_admin_key to be set.
 */
function createGhostClient(magazine) {
  if (!magazine.ghost_url || !magazine.ghost_admin_key) {
    throw new Error('Magazine is missing ghost_url or ghost_admin_key');
  }

  return new GhostAdminAPI({
    url: magazine.ghost_url,          // e.g. http://ghost:2368 in Docker
    key: magazine.ghost_admin_key,    // e.g. "id:secret"
    version: 'v5.0'
  });
}

/**
 * Convert markdown (from articles.body_markdown) to HTML for Ghost.
 */
function markdownToHtml(markdown) {
  return marked(markdown || '');
}

module.exports = { createGhostClient, markdownToHtml };

