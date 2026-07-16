const fs = require('fs');
const path = require('path');

// Helper to wrap script lines
function createScriptEvent(listen, lines) {
  return {
    listen: listen,
    script: {
      type: "text/javascript",
      exec: lines
    }
  };
}

// Common assertion snippets that can be reused
const commonTests = {
  responseTime: "pm.test('Response time is less than 2000ms', function () { pm.expect(pm.response.responseTime).to.be.below(2000); });",
  contentTypeJson: "pm.test('Content-Type is JSON', function () { pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'); });",
  hasHeader: (headerName) => `pm.test('Response contains header ${headerName}', function () { pm.response.to.have.header('${headerName}'); });`
};

const collection = {
  info: {
    name: "Restful Booker Enterprise Automation Suite",
    description: "Enterprise-grade API automation framework for Restful Booker API showcasing E2E, positive, negative, and data-driven testing.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  item: [
    {
      name: "Utilities",
      item: [
        {
          name: "Health Check",
          event: [
            createScriptEvent("test", [
              "// Verify health check response",
              "pm.test('Status code is 201 (Created)', function () {",
              "    pm.response.to.have.status(201);",
              "});",
              commonTests.responseTime,
              "pm.test('Response body matches \"Created\"', function () {",
              "    pm.expect(pm.response.text()).to.equal('Created');",
              "});"
            ])
          ],
          request: {
            method: "GET",
            header: [],
            url: {
              raw: "{{baseUrl}}/ping",
              host: ["{{baseUrl}}"],
              path: ["ping"]
            }
          }
        }
      ]
    },
    {
      name: "Authentication",
      item: [
        {
          name: "Generate Token",
          event: [
            createScriptEvent("test", [
              "// Validate Authentication Token Generation",
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              commonTests.responseTime,
              commonTests.contentTypeJson,
              "pm.test('Token is present in response', function () {",
              "    var jsonData = pm.response.json();",
              "    pm.expect(jsonData).to.have.property('token');",
              "    pm.expect(jsonData.token).to.be.a('string');",
              "    pm.expect(jsonData.token.length).to.be.above(0);",
              "    // Save token for subsequent requests",
              "    pm.environment.set('token', jsonData.token);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              {
                key: "Content-Type",
                value: "application/json"
              }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                username: "{{username}}",
                password: "{{password}}"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/auth",
              host: ["{{baseUrl}}"],
              path: ["auth"]
            }
          }
        }
      ]
    },
    {
      name: "Booking",
      item: [
        {
          name: "Create Booking",
          event: [
            createScriptEvent("prerequest", [
              "// Generate dynamic mock data or read from data-driven runner",
              "if (pm.iterationData.get('firstname')) {",
              "    console.log('Running in Data-Driven Mode');",
              "    pm.environment.set('firstname', pm.iterationData.get('firstname'));",
              "    pm.environment.set('lastname', pm.iterationData.get('lastname'));",
              "    pm.environment.set('totalprice', pm.iterationData.get('totalprice'));",
              "    pm.environment.set('depositpaid', pm.iterationData.get('depositpaid'));",
              "    pm.environment.set('checkin', pm.iterationData.get('checkin'));",
              "    pm.environment.set('checkout', pm.iterationData.get('checkout'));",
              "    pm.environment.set('additionalneeds', pm.iterationData.get('additionalneeds'));",
              "} else {",
              "    console.log('Running in Dynamic Random Mode');",
              "    const randomStr = () => Math.random().toString(36).substring(2, 8);",
              "    const checkinDate = new Date();",
              "    checkinDate.setDate(checkinDate.getDate() + 1);",
              "    const checkoutDate = new Date();",
              "    checkoutDate.setDate(checkoutDate.getDate() + 5);",
              "",
              "    pm.environment.set('firstname', 'Auto_' + randomStr());",
              "    pm.environment.set('lastname', 'QA_' + randomStr());",
              "    pm.environment.set('totalprice', Math.floor(Math.random() * 800) + 100);",
              "    pm.environment.set('depositpaid', Math.random() > 0.3);",
              "    pm.environment.set('checkin', checkinDate.toISOString().split('T')[0]);",
              "    pm.environment.set('checkout', checkoutDate.toISOString().split('T')[0]);",
              "    pm.environment.set('additionalneeds', 'Breakfast & Wifi');",
              "}"
            ]),
            createScriptEvent("test", [
              "// Validate Booking Creation",
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              commonTests.responseTime,
              commonTests.contentTypeJson,
              "",
              "var jsonData = pm.response.json();",
              "",
              "pm.test('Booking ID exists and is a number', function () {",
              "    pm.expect(jsonData).to.have.property('bookingid');",
              "    pm.expect(jsonData.bookingid).to.be.a('number');",
              "    // Save for chaining requests",
              "    pm.environment.set('bookingId', jsonData.bookingid);",
              "});",
              "",
              "pm.test('Validate booking payload matches request data', function () {",
              "    var booking = jsonData.booking;",
              "    pm.expect(booking.firstname).to.eql(pm.environment.get('firstname'));",
              "    pm.expect(booking.lastname).to.eql(pm.environment.get('lastname'));",
              "    pm.expect(booking.totalprice).to.eql(Number(pm.environment.get('totalprice')));",
              "    pm.expect(booking.depositpaid).to.eql(String(pm.environment.get('depositpaid')) === 'true' || pm.environment.get('depositpaid') === true);",
              "    pm.expect(booking.bookingdates.checkin).to.eql(pm.environment.get('checkin'));",
              "    pm.expect(booking.bookingdates.checkout).to.eql(pm.environment.get('checkout'));",
              "    pm.expect(booking.additionalneeds).to.eql(pm.environment.get('additionalneeds'));",
              "});",
              "",
              "// JSON Schema Validation",
              "const schema = {",
              "    'type': 'object',",
              "    'required': ['bookingid', 'booking'],",
              "    'properties': {",
              "        'bookingid': { 'type': 'number' },",
              "        'booking': {",
              "            'type': 'object',",
              "            'required': ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates'],",
              "            'properties': {",
              "                'firstname': { 'type': 'string' },",
              "                'lastname': { 'type': 'string' },",
              "                'totalprice': { 'type': 'number' },",
              "                'depositpaid': { 'type': 'boolean' },",
              "                'bookingdates': {",
              "                    'type': 'object',",
              "                    'required': ['checkin', 'checkout'],",
              "                    'properties': {",
              "                        'checkin': { 'type': 'string', 'format': 'date' },",
              "                        'checkout': { 'type': 'string', 'format': 'date' }",
              "                    }",
              "                },",
              "                'additionalneeds': { 'type': 'string' }",
              "            }",
              "        }",
              "    }",
              "};",
              "pm.test('Response Schema is Valid', function () {",
              "    pm.response.to.have.jsonSchema(schema);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "{{firstname}}",
                lastname: "{{lastname}}",
                totalprice: "{{totalprice}}",
                depositpaid: "{{depositpaid}}",
                bookingdates: {
                  checkin: "{{checkin}}",
                  checkout: "{{checkout}}"
                },
                additionalneeds: "{{additionalneeds}}"
              }, null, 2).replace(/"{{totalprice}}"/g, "{{totalprice}}").replace(/"{{depositpaid}}"/g, "{{depositpaid}}")
            },
            url: {
              raw: "{{baseUrl}}/booking",
              host: ["{{baseUrl}}"],
              path: ["booking"]
            }
          }
        },
        {
          name: "Get Booking",
          event: [
            createScriptEvent("test", [
              "// Validate Retrieving Booking",
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              commonTests.responseTime,
              commonTests.contentTypeJson,
              "",
              "var jsonData = pm.response.json();",
              "",
              "pm.test('Validate booking details match stored environment variables', function () {",
              "    pm.expect(jsonData.firstname).to.eql(pm.environment.get('firstname'));",
              "    pm.expect(jsonData.lastname).to.eql(pm.environment.get('lastname'));",
              "    pm.expect(jsonData.totalprice).to.eql(Number(pm.environment.get('totalprice')));",
              "    pm.expect(jsonData.depositpaid).to.eql(String(pm.environment.get('depositpaid')) === 'true' || pm.environment.get('depositpaid') === true);",
              "    pm.expect(jsonData.bookingdates.checkin).to.eql(pm.environment.get('checkin'));",
              "    pm.expect(jsonData.bookingdates.checkout).to.eql(pm.environment.get('checkout'));",
              "    pm.expect(jsonData.additionalneeds).to.eql(pm.environment.get('additionalneeds'));",
              "});",
              "",
              "// JSON Schema Validation for single booking details",
              "const schema = {",
              "    'type': 'object',",
              "    'required': ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates'],",
              "    'properties': {",
              "        'firstname': { 'type': 'string' },",
              "        'lastname': { 'type': 'string' },",
              "        'totalprice': { 'type': 'number' },",
              "        'depositpaid': { 'type': 'boolean' },",
              "        'bookingdates': {",
              "            'type': 'object',",
              "            'required': ['checkin', 'checkout'],",
              "            'properties': {",
              "                'checkin': { 'type': 'string' },",
              "                'checkout': { 'type': 'string' }",
              "            }",
              "        },",
              "        'additionalneeds': { 'type': 'string' }",
              "    }",
              "};",
              "pm.test('Get Booking Schema is Valid', function () {",
              "    pm.response.to.have.jsonSchema(schema);",
              "});"
            ])
          ],
          request: {
            method: "GET",
            header: [
              { key: "Accept", value: "application/json" }
            ],
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Update Booking",
          event: [
            createScriptEvent("prerequest", [
              "// Dynamic updates preparation",
              "pm.environment.set('updatedFirstname', pm.environment.get('firstname') + '_Updated');",
              "pm.environment.set('updatedAdditionalNeeds', 'Spa Treatment');"
            ]),
            createScriptEvent("test", [
              "// Validate Full Update",
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              commonTests.responseTime,
              commonTests.contentTypeJson,
              "",
              "var jsonData = pm.response.json();",
              "",
              "pm.test('Verify fields were updated correctly', function () {",
              "    pm.expect(jsonData.firstname).to.eql(pm.environment.get('updatedFirstname'));",
              "    pm.expect(jsonData.additionalneeds).to.eql(pm.environment.get('updatedAdditionalNeeds'));",
              "    // Ensure other fields did not change",
              "    pm.expect(jsonData.lastname).to.eql(pm.environment.get('lastname'));",
              "    pm.expect(jsonData.totalprice).to.eql(Number(pm.environment.get('totalprice')));",
              "});"
            ])
          ],
          request: {
            method: "PUT",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" },
              { key: "Cookie", value: "token={{token}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "{{updatedFirstname}}",
                lastname: "{{lastname}}",
                totalprice: "{{totalprice}}",
                depositpaid: "{{depositpaid}}",
                bookingdates: {
                  checkin: "{{checkin}}",
                  checkout: "{{checkout}}"
                },
                additionalneeds: "{{updatedAdditionalNeeds}}"
              }, null, 2).replace(/"{{totalprice}}"/g, "{{totalprice}}").replace(/"{{depositpaid}}"/g, "{{depositpaid}}")
            },
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Partial Update",
          event: [
            createScriptEvent("prerequest", [
              "// Dynamic patch validation data",
              "pm.environment.set('patchedFirstname', pm.environment.get('firstname') + '_Patched');"
            ]),
            createScriptEvent("test", [
              "// Validate Partial Update (PATCH)",
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              commonTests.responseTime,
              commonTests.contentTypeJson,
              "",
              "var jsonData = pm.response.json();",
              "",
              "pm.test('Verify patched fields updated, other fields remains same', function () {",
              "    pm.expect(jsonData.firstname).to.eql(pm.environment.get('patchedFirstname'));",
              "    // Additional needs stays the same as updated previously",
              "    pm.expect(jsonData.additionalneeds).to.eql(pm.environment.get('updatedAdditionalNeeds'));",
              "});"
            ])
          ],
          request: {
            method: "PATCH",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" },
              { key: "Cookie", value: "token={{token}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "{{patchedFirstname}}"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Delete Booking",
          event: [
            createScriptEvent("test", [
              "// Validate Delete Operation",
              "pm.test('Status code is 201 (Created) for delete', function () {",
              "    pm.response.to.have.status(201);",
              "});",
              commonTests.responseTime,
              "pm.test('Response body matches \"Created\"', function () {",
              "    pm.expect(pm.response.text()).to.equal('Created');",
              "});"
            ])
          ],
          request: {
            method: "DELETE",
            header: [
              { key: "Cookie", value: "token={{token}}" }
            ],
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Verify Booking No Longer Exists",
          event: [
            createScriptEvent("test", [
              "// Validate Booking is deleted",
              "pm.test('Status code is 404 (Not Found)', function () {",
              "    pm.response.to.have.status(404);",
              "});",
              commonTests.responseTime
            ])
          ],
          request: {
            method: "GET",
            header: [
              { key: "Accept", value: "application/json" }
            ],
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        }
      ]
    },
    {
      name: "Negative Tests",
      item: [
        {
          name: "Invalid Login - Wrong Credentials",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              "pm.test('Response contains Bad credentials reason', function () {",
              "    var jsonData = pm.response.json();",
              "    pm.expect(jsonData).to.have.property('reason');",
              "    pm.expect(jsonData.reason).to.eql('Bad credentials');",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                username: "admin",
                password: "wrong_password123"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/auth",
              host: ["{{baseUrl}}"],
              path: ["auth"]
            }
          }
        },
        {
          name: "Invalid Login - Missing Username",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              "pm.test('Response contains Bad credentials reason', function () {",
              "    var jsonData = pm.response.json();",
              "    pm.expect(jsonData.reason).to.eql('Bad credentials');",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                password: "password123"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/auth",
              host: ["{{baseUrl}}"],
              path: ["auth"]
            }
          }
        },
        {
          name: "Invalid Login - Missing Password",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 200', function () {",
              "    pm.response.to.have.status(200);",
              "});",
              "pm.test('Response contains Bad credentials reason', function () {",
              "    var jsonData = pm.response.json();",
              "    pm.expect(jsonData.reason).to.eql('Bad credentials');",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                username: "admin"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/auth",
              host: ["{{baseUrl}}"],
              path: ["auth"]
            }
          }
        },
        {
          name: "Get Non-Existent Booking",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 404 (Not Found)', function () {",
              "    pm.response.to.have.status(404);",
              "});"
            ])
          ],
          request: {
            method: "GET",
            header: [
              { key: "Accept", value: "application/json" }
            ],
            url: {
              raw: "{{baseUrl}}/booking/999999999",
              host: ["{{baseUrl}}"],
              path: ["booking", "999999999"]
            }
          }
        },
        {
          name: "Create Booking - Missing Required Fields",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 500 (Internal Server Error)', function () {",
              "    pm.response.to.have.status(500);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "John"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/booking",
              host: ["{{baseUrl}}"],
              path: ["booking"]
            }
          }
        },
        {
          name: "Create Booking - Empty Body",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 500 (Internal Server Error) for empty body', function () {",
              "    pm.response.to.have.status(500);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: ""
            },
            url: {
              raw: "{{baseUrl}}/booking",
              host: ["{{baseUrl}}"],
              path: ["booking"]
            }
          }
        },
        {
          name: "Create Booking - Invalid JSON Payload",
          event: [
            createScriptEvent("test", [
              "// Restful booker returns 400 Bad Request or 500 on malformed json, verify it fails",
              "pm.test('Status code indicates bad request or server error', function () {",
              "    pm.expect(pm.response.code).to.be.oneOf([400, 500]);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: "{ \"firstname\": \"John\", "
            },
            url: {
              raw: "{{baseUrl}}/booking",
              host: ["{{baseUrl}}"],
              path: ["booking"]
            }
          }
        },
        {
          name: "Wrong HTTP Method - POST to Health Check",
          event: [
            createScriptEvent("test", [
              "// POST to /ping should return 405 Method Not Allowed or 404",
              "pm.test('Status code is 405 or 404', function () {",
              "    pm.expect(pm.response.code).to.be.oneOf([404, 405]);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [],
            url: {
              raw: "{{baseUrl}}/ping",
              host: ["{{baseUrl}}"],
              path: ["ping"]
            }
          }
        },
        {
          name: "Update Booking - Unauthorized (No Token)",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 403 (Forbidden)', function () {",
              "    pm.response.to.have.status(403);",
              "});"
            ])
          ],
          request: {
            method: "PUT",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "James",
                lastname: "Brown",
                totalprice: 111,
                depositpaid: true,
                bookingdates: {
                  checkin: "2026-08-01",
                  checkout: "2026-08-10"
                },
                additionalneeds: "Breakfast"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Delete Booking - Unauthorized (No Token)",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 403 (Forbidden)', function () {",
              "    pm.response.to.have.status(403);",
              "});"
            ])
          ],
          request: {
            method: "DELETE",
            header: [],
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Update Booking - Expired/Invalid Token",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 403 (Forbidden)', function () {",
              "    pm.response.to.have.status(403);",
              "});"
            ])
          ],
          request: {
            method: "PUT",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Accept", value: "application/json" },
              { key: "Cookie", value: "token=invalidtoken12345" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "James",
                lastname: "Brown",
                totalprice: 111,
                depositpaid: true,
                bookingdates: {
                  checkin: "2026-08-01",
                  checkout: "2026-08-10"
                },
                additionalneeds: "Breakfast"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "404 Endpoint Validation",
          event: [
            createScriptEvent("test", [
              "pm.test('Status code is 404 (Not Found)', function () {",
              "    pm.response.to.have.status(404);",
              "});"
            ])
          ],
          request: {
            method: "GET",
            header: [],
            url: {
              raw: "{{baseUrl}}/invalidendpointpath123",
              host: ["{{baseUrl}}"],
              path: ["invalidendpointpath123"]
            }
          }
        },
        {
          name: "Method Not Allowed - POST to Booking Detail",
          event: [
            createScriptEvent("test", [
              "// POST to booking detail endpoint /booking/:id should return 405 Method Not Allowed or 404 Not Found",
              "pm.test('Status code is 405 or 404', function () {",
              "    pm.expect(pm.response.code).to.be.oneOf([404, 405]);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                firstname: "Test"
              }, null, 2)
            },
            url: {
              raw: "{{baseUrl}}/booking/{{bookingId}}",
              host: ["{{baseUrl}}"],
              path: ["booking", "{{bookingId}}"]
            }
          }
        },
        {
          name: "Create Booking - Unsupported Media Type",
          event: [
            createScriptEvent("test", [
              "// Content-Type is text/plain. Booker requires application/json and returns 415 or 500",
              "pm.test('Status code is 415 (Unsupported Media Type) or 500', function () {",
              "    pm.expect(pm.response.code).to.be.oneOf([415, 500]);",
              "});"
            ])
          ],
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "text/plain" },
              { key: "Accept", value: "application/json" }
            ],
            body: {
              mode: "raw",
              raw: "firstname=John&lastname=Doe"
            },
            url: {
              raw: "{{baseUrl}}/booking",
              host: ["{{baseUrl}}"],
              path: ["booking"]
            }
          }
        }
      ]
    }
  ]
};

// Write compilation script output to Collection.json
const dest = path.join(__dirname, 'Collection.json');
fs.writeFileSync(dest, JSON.stringify(collection, null, 2), 'utf-8');
console.log('Collection.json successfully compiled!');
