import assert from 'node:assert/strict';

const backendUrl = process.env.SMOKE_BACKEND_URL || 'http://localhost:4000/api/v1';
const landingUrl = process.env.SMOKE_LANDING_URL || 'http://localhost:3000';
const superAdminEmail = process.env.SMOKE_SUPER_ADMIN_EMAIL;
const superAdminPassword = process.env.SMOKE_SUPER_ADMIN_PASSWORD;

if (!superAdminEmail || !superAdminPassword) {
  throw new Error('Set SMOKE_SUPER_ADMIN_EMAIL and SMOKE_SUPER_ADMIN_PASSWORD before running the smoke flow.');
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const payload = await response.json().catch(() => null);
  assert.equal(response.ok, true, `${options.method || 'GET'} ${url} failed: ${JSON.stringify(payload)}`);
  return payload?.data ?? payload;
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const enquiry = {
  companyName: `Smoke Construction ${suffix}`,
  contactPerson: 'BuildFlow Smoke Test',
  email: `smoke-${suffix}@example.test`,
  phone: '+1-555-0100',
  city: 'Sydney',
  state: 'NSW',
};

const landingResponse = await fetch(`${landingUrl}/free-trial`);
assert.equal(landingResponse.ok, true, `Landing page unavailable at ${landingUrl}/free-trial`);

const submitted = await request(`${backendUrl}/public/enquiries`, { method: 'POST', body: JSON.stringify(enquiry) });
const enquiryId = submitted.enquiry?.id;
assert.ok(enquiryId, 'Public enquiry did not return an enquiry id');

const superAdmin = await request(`${backendUrl}/auth/login`, { method: 'POST', body: JSON.stringify({ email: superAdminEmail, password: superAdminPassword }) });
assert.ok(superAdmin.accessToken, 'Super admin login did not return an access token');

const approved = await request(`${backendUrl}/enquiries/${enquiryId}/approve`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${superAdmin.accessToken}` },
  body: JSON.stringify({}),
});
assert.ok(approved.tenant?.id && approved.tenant?.slug, 'Approval did not provision a tenant');
assert.ok(approved.tempPassword, 'Approval did not return the provisioned temporary password');

const tenantUser = await request(`${backendUrl}/auth/login`, {
  method: 'POST',
  body: JSON.stringify({ email: enquiry.email, password: approved.tempPassword }),
});
assert.ok(tenantUser.accessToken, 'Provisioned tenant user could not log in');

const tenantHeaders = {
  Authorization: `Bearer ${tenantUser.accessToken}`,
  'x-tenant-id': approved.tenant.id,
};
const created = await request(`${backendUrl}/projects`, {
  method: 'POST',
  headers: tenantHeaders,
  body: JSON.stringify({ name: `Smoke Project ${suffix}`, clientName: enquiry.companyName }),
});
assert.ok(created.id, 'Project CRUD create did not return a project');

await request(`${backendUrl}/projects/${created.id}`, {
  method: 'PATCH',
  headers: tenantHeaders,
  body: JSON.stringify({ description: 'Updated by BuildFlow smoke flow' }),
});
await request(`${backendUrl}/projects/${created.id}`, { method: 'DELETE', headers: tenantHeaders });

console.log(`Smoke flow passed: landing -> enquiry ${enquiryId} -> approval -> tenant login -> project CRUD (${approved.tenant.slug})`);
