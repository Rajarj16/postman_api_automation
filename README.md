# Restful Booker API Automation Framework

An enterprise-grade Postman & Newman API Automation Framework designed for testing the **Restful Booker API** (`https://restful-booker.herokuapp.com`). 

This project demonstrates production-ready API testing patterns, including end-to-end (E2E) CRUD validation, dynamic data generation, JSON schema validation, environment switching, data-driven testing (via JSON/CSV), and professional HTML report generation.

---

## 🛠️ Technology Stack
*   **API Testing Tool**: [Postman](https://www.postman.com/) (Collection & Environments)
*   **Test Runner**: [Newman v6](https://www.npmjs.com/package/newman) (CLI runner for Postman)
*   **Reports**: [Newman HTML Extra Reporter](https://www.npmjs.com/package/newman-reporter-htmlextra) (Dashboard and charts)
*   **Engine**: Node.js & Javascript (PM assertions library)
*   **Libraries**: Ajv (built-in JSON Schema Validator), Lodash (utility scripts)

---

## 📂 Project Structure
```
api_automation/
├── Collection.json          # Main test collection with folders, requests, scripts, and assertions
├── Environment.json         # QA Environment configurations (variables, authorization credentials)
├── TestData.json            # JSON data profile for data-driven testing
├── TestData.csv             # CSV data profile for data-driven testing
├── package.json             # Node.js project file with helper test scripts
├── README.md                # Framework documentation
├── newman/
│   └── runner.js            # Programmatic Newman test runner (handles environment switching)
├── reports/                 # Output directory for generated HTML Extra dashboards
└── screenshots/             # QA execution logs and reports visualization
```

---

## 🔁 Test Suite Workflow
The collection runs through a sequential lifecycle, chaining variables from one request to the next:

```mermaid
graph TD
    A[Utilities: Health Check] --> B[Auth: Generate Token]
    B --> C[Booking: Create Booking]
    C --> D[Booking: Get Booking]
    D --> E[Booking: Update Booking PUT]
    E --> F[Booking: Partial Update PATCH]
    F --> G[Booking: Delete Booking]
    G --> H[Booking: Verify Deletion 404]
    H --> I[Run Negative Tests Folder]
```

1.  **Health Check**: Verifies that the Restful Booker API is up and running.
2.  **Generate Token**: POST request generating an access token which is dynamically saved to the environment variables (`token`).
3.  **Create Booking**: Dynamically generates random booking info (or fetches from data-driven files), creates a booking, asserts the response structure, and stores `bookingId`.
4.  **Get Booking**: Retrieves details of the newly created booking by ID and asserts values match the created payload.
5.  **Update Booking (PUT)**: Fully updates the booking using the generated `token` Cookie, validating that updates took effect.
6.  **Partial Update (PATCH)**: Modifies specific attributes of the booking.
7.  **Delete Booking (DELETE)**: Deletes the booking using authorization token.
8.  **Verify Deletion**: Performs a final GET request to assert a `404 Not Found` response code.
9.  **Negative Tests**: Triggers negative test cases for authentication errors, validation limits, bad formats, wrong HTTP methods, unauthorized access, and invalid media types.

---

## 🧪 Validations & Assertions
This framework implements strict testing standards:
*   **Response Headers & Metadata**: Content-Type, server response validation, status codes, and execution performance timings ($< 2000$ms).
*   **Data Consistency**: Response payload variables are checked against input properties.
*   **JSON Schema Validation**: Standardized AJV schema validations verify payload definitions (types, arrays, objects, required keys).
*   **Assert Type**: Custom Chai assertions (`pm.expect()`, `pm.test()`, `to.be.a()`, `to.have.property()`).

---

## ⚡ Execution Steps

### 1. Prerequisite
Make sure you have Node.js (v16+) installed.

```bash
# Clone the repository and navigate to the directory
cd api_automation

# Install local dependencies (newman & htmlextra reporter)
npm install
```

### 2. Run via Postman UI
1.  Open Postman.
2.  Click **Import** and choose `Collection.json` and `Environment.json`.
3.  Set the active environment to **Restful Booker - QA Environment**.
4.  Run the collection using the **Collection Runner**.

### 3. Run via Newman CLI
Execute the suite from your terminal:

```bash
# Run tests with basic CLI output
npm run test

# Run tests using the JSON Data-Driven input
npm run test:json-data

# Run tests using the CSV Data-Driven input
npm run test:csv-data
```

### 4. Run via Programmatic Runner & Generate HTML Reports
We have created a programmatic runner file `newman/runner.js` that compiles runs and outputs beautiful report dashboards:

```bash
# Run UAT suite (generates reports/report_uat.html)
node newman/runner.js UAT

# Run QA suite (generates reports/report_qa.html)
node newman/runner.js QA

# Run DEV suite (generates reports/report_dev.html)
node newman/runner.js DEV
```

You can also use:
```bash
npm run test:report
```

---

## 🌟 Advanced & Bonus Features

### 1. Data-Driven Testing
The project supports data-driven runs. When using `TestData.json` or `TestData.csv`, the collection's pre-request scripts automatically detect the data-driven iteration parameters and skip the random mock data generation, using the file values instead:

```bash
# Run with CSV profile
newman run Collection.json -e Environment.json -d TestData.csv -r cli,htmlextra
```

### 2. Dynamic Data Generation
In standalone modes, the `Pre-request Script` generates realistic mock values:
```javascript
const randomStr = () => Math.random().toString(36).substring(2, 8);
pm.environment.set('firstname', 'Auto_' + randomStr());
pm.environment.set('lastname', 'QA_' + randomStr());
pm.environment.set('totalprice', Math.floor(Math.random() * 800) + 100);
```

### 3. JSON Schema Validation
Using AJV built into Postman, responses are checked against pre-compiled JSON schemas to verify type safety:
```javascript
const schema = {
    'type': 'object',
    'required': ['bookingid', 'booking'],
    'properties': {
        'bookingid': { 'type': 'number' },
        ...
    }
};
pm.test('Response Schema is Valid', function () {
    pm.response.to.have.jsonSchema(schema);
});
```

### 4. Enterprise Retry Mechanism Example
In networks that experience intermittent timeouts, you can implement retry loops in the test scripts using `postman.setNextRequest(requestName)`.
Example pattern:
```javascript
// Retries the current request once if the server returned a transient 5xx error
if (pm.response.code >= 500 && pm.environment.get('retryCount') < 1) {
    pm.environment.set('retryCount', 1);
    postman.setNextRequest(pm.info.requestName);
} else {
    pm.environment.set('retryCount', 0); // reset
}
```

---

## 📈 Future Improvements
*   **CI/CD Integration**: Configure GitHub Actions to trigger newman test runner on every code push or scheduling.
*   **Slack Notifications**: Integrate webhook postings into `newman/runner.js` to notify the team of test failures.
*   **Token Refresh Handling**: Automatically refresh authentication tokens before they expire during long runs.
