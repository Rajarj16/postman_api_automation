const newman = require('newman');
const path = require('path');
const fs = require('fs');

// Fetch env parameter from CLI (default is QA)
const targetEnv = (process.argv[2] || 'QA').toUpperCase();

// Base URLs for different environments
const ENV_URLS = {
  DEV: 'https://restful-booker.herokuapp.com',     // In real life: 'https://dev-restful-booker.herokuapp.com'
  QA: 'https://restful-booker.herokuapp.com',      // Main test environment
  UAT: 'https://restful-booker.herokuapp.com'      // In real life: 'https://uat-restful-booker.herokuapp.com'
};

const selectedUrl = ENV_URLS[targetEnv] || ENV_URLS.QA;

console.log(`====================================================`);
console.log(`Restful Booker API Test Framework - Programmatic Runner`);
console.log(`Target Environment : ${targetEnv}`);
console.log(`Target API URL      : ${selectedUrl}`);
console.log(`====================================================`);

// Load environment configuration
const envPath = path.join(__dirname, '../Environment.json');
let environmentData;

try {
  const fileContent = fs.readFileSync(envPath, 'utf8');
  environmentData = JSON.parse(fileContent);
  
  // Override baseUrl variable dynamically in-memory based on targetEnv
  const baseUrlVar = environmentData.values.find(v => v.key === 'baseUrl');
  if (baseUrlVar) {
    baseUrlVar.value = selectedUrl;
  }
} catch (error) {
  console.error(`Failed to load Environment.json:`, error.message);
  process.exit(1);
}

// Make sure reports folder exists
const reportsDir = path.join(__dirname, '../reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

newman.run({
  collection: path.join(__dirname, '../Collection.json'),
  environment: environmentData, // pass the overridden object in-memory
  reporters: ['cli', 'htmlextra'],
  reporter: {
    htmlextra: {
      export: path.join(reportsDir, `report_${targetEnv.toLowerCase()}.html`),
      title: `Restful Booker API Automation Report [${targetEnv}]`,
      titleSize: 4,
      showSummary: true,
      showOnlyFails: false,
      showEnvironmentData: true,
      showFolderDescription: true,
      timezone: 'UTC'
    }
  }
}, function (err, summary) {
  if (err) {
    console.error('Newman run execution failed:', err);
    process.exit(1);
  }
  
  console.log(`====================================================`);
  console.log(`Execution complete.`);
  console.log(`HTML Report: ${path.join(reportsDir, `report_${targetEnv.toLowerCase()}.html`)}`);
  
  if (summary.run.failures && summary.run.failures.length > 0) {
    console.error(`❌ Newman run finished with ${summary.run.failures.length} assertion failures.`);
    process.exit(1);
  } else {
    console.log(`✅ Newman run completed successfully! All assertions passed.`);
    process.exit(0);
  }
});
