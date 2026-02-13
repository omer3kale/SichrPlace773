const express = require('express');
const { sql, getPool } = require('../db.js');
const { authenticateToken } = require('../middleware/authMiddleware.js');

const router = express.Router();

/**
 * @typedef {import('express').Request & { user?: { userId: string, role?: string } }} AuthenticatedRequest
 */

/**
 * @typedef {Object} ViewingRequestRow
 * @property {string} id - GUID, primary key
 * @property {string} apartment_id - GUID, foreign key to Apartments
 * @property {string} requester_id - GUID, foreign key to Users
 * @property {string} preferred_date - ISO date string (DATETIME2 in SQL)
 * @property {string} [questions] - Optional feedback/questions up to 2000 chars
 * @property {'pending'|'paid'|'assigned'|'scheduled'|'completed'|'cancelled'|'rejected'|'interested'|'not_interested'|'contracted'} status - Request status
 * @property {'pending'|'completed'|'failed'|'cancelled'|'refunded'} payment_status - Payment status
 * @property {string} [feedback] - Optional feedback up to 1000 chars
 * @property {string} created_at - ISO timestamp, set by SQL DEFAULT
 * @property {string} [updated_at] - ISO timestamp, nullable
 * 
 * Note: This typedef reflects the snake_case field names from VIEWING-REQUESTS-SCHEMA.sql
 * JavaScript code transforms these to camelCase when needed (via dto.js coalesce pattern)
 */

/**
 * Helper: Validate UUID/GUID format
 * @param {string} guid - String to validate
 * @returns {boolean} True if valid GUID format
 */
function isValidGuid(guid) {
  if (!guid || typeof guid !== 'string') return false;
  const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return guidRegex.test(guid);
}

// ============================================
// POST /api/viewing-request
// ============================================
/**
 * Create a new viewing request for an apartment
 * 
 * Protected route (requires authentication).
 * 
 * Request body:
 *   - apartmentId (required, GUID string)
 *   - preferredDate (required, ISO date string)
 *   - questions (optional, max 2000 chars)
 * 
 * Responses:
 *   - 201: Request created successfully
 *   - 400: Validation error
 *   - 401: Unauthorized
 *   - 404: Apartment not found or unavailable
 *   - 500: Server error
 *
 * @param {AuthenticatedRequest} req
 * @param {import('express').Response} res
 */
router.post('/viewing-request', authenticateToken, async (req, res) => {
  try {
    const { apartmentId, preferredDate, questions } = req.body;
    const userId = req.user?.userId;

    // ============================================
    // Input Validation
    // ============================================

    // Validate apartmentId
    if (!apartmentId) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'apartmentId is required',
      });
    }

    if (!isValidGuid(apartmentId)) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'apartmentId must be a valid GUID',
      });
    }

    // Validate preferredDate
    if (!preferredDate) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'preferredDate is required',
      });
    }

    const parsedDate = new Date(preferredDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'preferredDate must be a valid ISO date string',
      });
    }

    // Validate questions (optional)
    if (questions !== undefined && questions !== null) {
      if (typeof questions !== 'string') {
        return res.status(400).json({
          error: 'Validation error',
          details: 'questions must be a string',
        });
      }

      if (questions.length > 2000) {
        return res.status(400).json({
          error: 'Validation error',
          details: 'questions must not exceed 2000 characters',
        });
      }
    }

    // ============================================
    // Database Operations
    // ============================================

    const pool = await getPool();

    // Check if apartment exists and is available
    const apartmentCheckResult = await pool
      .request()
      .input('apartmentId', sql.UniqueIdentifier, apartmentId)
      .query(
        `SELECT id, title, status, is_active FROM [Apartments]
         WHERE id = @apartmentId AND is_active = 1`
      );

    if (apartmentCheckResult.recordset.length === 0) {
      return res.status(404).json({
        error: 'Apartment not found',
        details: 'The apartment does not exist or is inactive',
      });
    }

    const apartment = apartmentCheckResult.recordset[0];

    if (apartment.status !== 'available') {
      return res.status(404).json({
        error: 'Apartment unavailable',
        details: `Apartment status is "${apartment.status}", not available for viewing requests`,
      });
    }

    // Insert into ViewingRequests table
    const insertResult = await pool
      .request()
      .input('apartment_id', sql.UniqueIdentifier, apartmentId)
      .input('requester_id', sql.UniqueIdentifier, userId)
      .input('preferred_date', sql.DateTime2(7), parsedDate)
      .input('questions', sql.NVarChar(2000), questions || null)
      .query(
        `INSERT INTO [ViewingRequests] 
          (apartment_id, requester_id, preferred_date, questions, status, payment_status)
         OUTPUT INSERTED.id, INSERTED.status
         VALUES (@apartment_id, @requester_id, @preferred_date, @questions, 'pending', 'pending')`
      );

    const newRequest = insertResult.recordset[0];

    console.log(
      `✓ Viewing request created: ${newRequest.id} for apartment ${apartment.title} (${apartmentId})`
    );

    return res.status(201).json({
      id: newRequest.id,
      status: newRequest.status,
      message: 'Viewing request submitted successfully. Payment link will be sent soon.',
    });
  } catch (/** @type {any} */ error) {
    console.error('Viewing request creation error:', error?.message);
    return res.status(500).json({
      error: 'Failed to create viewing request',
      details: error?.message || 'Unknown error',
    });
  }
});

// ============================================
// POST /api/viewing-request-failed
// ============================================
/**
 * Mark a viewing as "not interested" / didn't work out
 * 
 * Protected route (requires authentication).
 * User must be the requester of the viewing request.
 * Only allowed if current status is 'completed' or 'approved'.
 * 
 * Request body:
 *   - viewingRequestId (required, GUID string)
 *   - reason (optional, max 1000 chars)
 * 
 * Responses:
 *   - 200: Successfully marked as not interested
 *   - 400: Validation error or invalid state transition
 *   - 401: Unauthorized
 *   - 403: Viewing request does not belong to user
 *   - 404: Viewing request not found
 *   - 500: Server error
 *
 * @param {AuthenticatedRequest} req
 * @param {import('express').Response} res
 */
router.post('/viewing-request-failed', authenticateToken, async (req, res) => {
  try {
    const { viewingRequestId, reason } = req.body;
    const userId = req.user?.userId;

    // ============================================
    // Input Validation
    // ============================================

    // Validate viewingRequestId
    if (!viewingRequestId) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'viewingRequestId is required',
      });
    }

    if (!isValidGuid(viewingRequestId)) {
      return res.status(400).json({
        error: 'Validation error',
        details: 'viewingRequestId must be a valid GUID',
      });
    }

    // Validate reason (optional)
    if (reason !== undefined && reason !== null) {
      if (typeof reason !== 'string') {
        return res.status(400).json({
          error: 'Validation error',
          details: 'reason must be a string',
        });
      }

      if (reason.length > 1000) {
        return res.status(400).json({
          error: 'Validation error',
          details: 'reason must not exceed 1000 characters',
        });
      }
    }

    // ============================================
    // Database Operations
    // ============================================

    const pool = await getPool();

    // Load viewing request
    const requestResult = await pool
      .request()
      .input('viewingRequestId', sql.UniqueIdentifier, viewingRequestId)
      .query(
        `SELECT id, requester_id, status, apartment_id FROM [ViewingRequests]
         WHERE id = @viewingRequestId`
      );

    if (requestResult.recordset.length === 0) {
      return res.status(404).json({
        error: 'Viewing request not found',
        details: 'The viewing request does not exist',
      });
    }

    const viewingRequest = requestResult.recordset[0];

    // Check ownership
    if (viewingRequest.requester_id.toLowerCase() !== userId.toLowerCase()) {
      return res.status(403).json({
        error: 'Forbidden',
        details: 'This viewing request does not belong to you',
      });
    }

    // Check if status allows transition
    const allowedStatuses = ['completed', 'approved'];
    if (!allowedStatuses.includes(viewingRequest.status)) {
      return res.status(400).json({
        error: 'Invalid state transition',
        details: `Cannot mark as not interested when status is "${viewingRequest.status}". Only "${allowedStatuses.join('" or "')}" viewings can be marked as not interested.`,
      });
    }

    // Update status to 'not_interested'
    await pool
      .request()
      .input('viewingRequestId', sql.UniqueIdentifier, viewingRequestId)
      .input('reason', sql.NVarChar(1000), reason || null)
      .query(
        `UPDATE [ViewingRequests]
         SET status = 'not_interested', feedback = @reason
         WHERE id = @viewingRequestId`
      );

    console.log(
      `✓ Viewing request ${viewingRequestId} marked as not interested by ${userId}`
    );

    // Log that free viewings should be granted
    console.log(
      `✓ Note: User ${userId} should be granted 2 free additional viewings (TODO: implement free viewings tracking)`
    );

    return res.status(200).json({
      message: 'Viewing marked as not interested. We will follow up with alternatives.',
    });
  } catch (/** @type {any} */ error) {
    console.error('Viewing request failed update error:', error?.message);
    return res.status(500).json({
      error: 'Failed to update viewing request',
      details: error?.message || 'Unknown error',
    });
  }
});

module.exports = router;
