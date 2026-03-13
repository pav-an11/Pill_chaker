# AI Medicine Dosage Checker

A full-stack web application that estimates drug dosage based on user's height, weight, and age. It directly queries the OpenFDA API for real-time drug labels and usage instructions, featuring a beautiful modern user interface.

## Tech Stack
* **Frontend**: Vanilla HTML / CSS / JS (Responsive, zero dependencies)
* **Backend**: Node.js, Express.js (Security with Helmet, CORS, Rate Limiting)
* **Data Source**: OpenFDA API (No internal database)

## Features
- Calculates patient BMI.
- Estimates dosage ranges.
- Fetches real-time warnings, dosage instructions, and purpose from the FDA API.
- Implements request rate limiting to prevent abuse.
- Input validation and sanitization using express-validator.
- Fully responsive and polished modern UI.

## Local Development Setup

1. Make sure [Node.js](https://nodejs.org/) is installed.
2. Clone or download this project.
3. Navigate into the project directory and install the dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm start
   ```
5. Open your browser and navigate to `http://localhost:3000`.

## Deployment Instructions (Production)

This backend runs as a standard Node.js Express app and serves the frontend statically. It does not use a database, making deployment minimal and frictionless.

### Deploying to Render, Heroku, or Railway
1. Push the code to a GitHub repository.
2. Connect the repository to your chosen modern PaaS (e.g., Render Web Service, Railway, Heroku).
3. Set the Build Command to `npm install`.
4. Set the Start Command to `npm start` or `node server.js`.
5. The provider will automatically assign a `PORT` environment variable which Express will intercept automatically.
6. Deploy your app!

### Environment Variables
- `PORT` - Optional. The port to run the server on (defaults to 3000).

## Security Measures
- **Rate Limiting:** Protects your server and the FDA API from proxy abuse.
- **Helmet Headers:** Secures the Express app by setting various HTTP headers.
- **Sanitization:** All input is passed through strict checks and sanitization via `express-validator` to prevent XSS.
