// backend/routes/favorites.js
// Routes for managing user's favorite apartments
// Schema source of truth: docs/sql/FAVORITES-SCHEMA.sql

/**
 * @typedef {Object} FavoriteRow
 * Raw row from FAVORITES table in MSSQL
 * @property {string} id - UNIQUEIDENTIFIER (primary key)
 * @property {string} user_id - UNIQUEIDENTIFIER (FK to Users)
 * @property {string} apartment_id - UNIQUEIDENTIFIER (FK to Apartments)
 * @property {string} created_at - DATETIME2 (ISO 8601 timestamp)
 */

/**
 * @typedef {Object} FavoriteDTO
 * Transformed favorite for client consumption
 * @property {string} apartmentId - Apartment identifier
 * @property {string} createdAt - When favorite was created (ISO 8601)
 */

/**
 * Convert FavoriteRow (SQL snake_case) to FavoriteDTO (JavaScript camelCase)
 * @param {FavoriteRow} sqlRow
 * @returns {FavoriteDTO}
 */
function toFavoriteDTO(sqlRow) {
  if (!sqlRow) return {};
  return {
    apartmentId: sqlRow.apartment_id,
    createdAt: sqlRow.created_at,
  };
}

/**
 * POST /api/favorites
 * Add an apartment to user's favorites
 * Request body: { apartmentId: string }
 * Response: { apartmentId: string, createdAt: string }
 * Error: 409 Conflict if already favorited, 404 if apartment doesn't exist
 */
async function addFavorite(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Favorites service is not yet available',
  });
}

/**
 * DELETE /api/favorites/:apartmentId
 * Remove an apartment from user's favorites
 * Response: 204 No Content on success
 * Error: 404 if not in favorites
 */
async function removeFavorite(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Favorites service is not yet available',
  });
}

/**
 * GET /api/favorites
 * List user's favorite apartments
 * Query params:
 *   - skip: number (default 0)
 *   - limit: number (default 20, max 100)
 * Response: { favorites: FavoriteDTO[], total: number }
 */
async function getFavorites(req, res) {
  // TODO: Implement after MSSQL available
  res.status(503).json({
    error: 'Database not available',
    message: 'Favorites service is not yet available',
  });
}

module.exports = {
  addFavorite,
  removeFavorite,
  getFavorites,
};
