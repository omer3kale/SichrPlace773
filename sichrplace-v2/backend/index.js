// backend/index.js
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

/** @type {import('express').Router} */
const apartmentsRouter = /** @type {import('express').Router} */ (
  /** @type {unknown} */ (require('./routes/apartments.js'))
);

/** @type {import('express').Router} */
const authRouter = /** @type {import('express').Router} */ (
  /** @type {unknown} */ (require('./routes/auth.js'))
);

/** @type {import('express').Router} */
const viewingRequestRouter = /** @type {import('express').Router} */ (
  /** @type {unknown} */ (require('./routes/viewingRequest.js'))
);

/** @type {import('express').Router} */
const applicantProfileRouter = /** @type {import('express').Router} */ (
  /** @type {unknown} */ (require('./routes/applicantProfile.js'))
);

/** @type {import('express').Router} */
const matchingRouter = /** @type {import('express').Router} */ (
  /** @type {unknown} */ (require('./routes/matching.js'))
);

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/applicant', applicantProfileRouter);
app.use('/api', matchingRouter);
app.use('/api', viewingRequestRouter);
app.use(apartmentsRouter);

// Only start server if this is the main module (not imported for testing)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`API server listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
