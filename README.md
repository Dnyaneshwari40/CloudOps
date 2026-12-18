CloudOps/
├── client/
│   ├── src/
│   │   ├── api/          # Axios client and incident API functions
│   │   ├── components/   # Reusable UI components
│   │   ├── features/     # Incident form and constants
│   │   ├── hooks/        # Incident data-fetching hooks
│   │   ├── layouts/      # Application layout
│   │   ├── pages/        # Dashboard and incident screens
│   │   ├── router/       # Client-side routes
│   │   └── utils/        # Formatting helpers
│   ├── test/
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/       # Database connection
│   │   ├── constants/    # Allowed incident values
│   │   ├── controllers/  # HTTP response handling
│   │   ├── middleware/   # Validation and error handling
│   │   ├── models/       # Mongoose schema
│   │   ├── routes/       # REST endpoints
│   │   ├── services/     # Business logic and aggregation
│   │   ├── utils/
│   │   ├── validators/   # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── test/
│   ├── .env.example
│   └── package.json
├── docs/
│   └── screenshots/    # Application screenshots
├── .gitignore
├── package-lock.json
├── package.json
└── README.md
