/**
 * Foundary — Idempotent Appwrite Sites Provisioner & Deployer
 * Provisions site `foundary-dev`, environment variables, custom domain rule `foundary-dev.hypertron.ai`,
 * packages clean source tarball, and deploys live on Appwrite Sites SSR.
 * Usage: npm run deploy:site
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client, Sites, Proxy, Framework, BuildRuntime, Adapter, ID } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));
loadEnvFile(path.resolve(process.cwd(), '.env'));

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://dev-appwrite.hypertron.ai/v1';
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6b0a9347000e30409e5a';
const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6b0a93610010f7c648df';
const API_KEY = process.env.APPWRITE_API_KEY;
const SITE_ID = process.env.APPWRITE_SITE_ID || 'foundary-dev';
const CUSTOM_DOMAIN = process.env.APPWRITE_CUSTOM_DOMAIN || 'foundary-dev.hypertron.ai';
const DEPLOY_ONLY = process.argv.includes('--deploy-only');

if (!API_KEY) {
  console.error('Missing APPWRITE_API_KEY in .env.local');
  process.exit(1);
}

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(API_KEY);
const sites = new Sites(client);
const proxy = new Proxy(client);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log(`Foundary Appwrite Site Deployer -> ${ENDPOINT} (project=${PROJECT_ID}, site=${SITE_ID})\n`);

  const specsRes = await sites.listSpecifications();
  const enabledSpecs = (specsRes.specifications || []).filter((s) => s.enabled !== false).map((s) => s.slug);
  const buildSpec = enabledSpecs.includes('s-8vcpu-8gb')
    ? 's-8vcpu-8gb'
    : enabledSpecs.includes('s-4vcpu-4gb')
      ? 's-4vcpu-4gb'
      : enabledSpecs[enabledSpecs.length - 1] || 's-2vcpu-2gb';
  const runtimeSpec = enabledSpecs.includes('s-4vcpu-4gb')
    ? 's-4vcpu-4gb'
    : enabledSpecs.includes('s-2vcpu-2gb')
      ? 's-2vcpu-2gb'
      : buildSpec;

  let site;
  try {
    site = await sites.get({ siteId: SITE_ID });
    console.log(`  [exists] site "${site.name}" (${site.$id})`);
  } catch {
    site = await sites.create({
      siteId: SITE_ID,
      name: 'Foundary Industrial Platform',
      framework: Framework.Nextjs,
      buildRuntime: BuildRuntime.Node22,
      enabled: true,
      logging: true,
      timeout: 30,
      installCommand: 'npm install',
      buildCommand: 'npm run build',
      outputDirectory: './.next',
      adapter: Adapter.Ssr,
      buildSpecification: buildSpec,
      runtimeSpecification: runtimeSpec,
    });
    console.log(`  [created] site "${site.name}" (${site.$id}) buildSpec=${buildSpec} runtimeSpec=${runtimeSpec}`);
  }

  if (!DEPLOY_ONLY) {
    const desiredVars = [
      { key: 'NEXT_PUBLIC_APPWRITE_ENDPOINT', value: ENDPOINT, secret: false },
      { key: 'NEXT_PUBLIC_APPWRITE_PROJECT_ID', value: PROJECT_ID, secret: false },
      { key: 'NEXT_PUBLIC_APPWRITE_DATABASE_ID', value: DATABASE_ID, secret: false },
      { key: 'NEXT_PUBLIC_APPWRITE_DOCS_BUCKET_ID', value: 'foundry_docs', secret: false },
      { key: 'NEXT_PUBLIC_APPWRITE_DISPATCH_BUCKET_ID', value: 'dispatch_media', secret: false },
      { key: 'NEXT_PUBLIC_APPWRITE_AVATARS_BUCKET_ID', value: 'avatars', secret: false },
      { key: 'APPWRITE_API_KEY', value: API_KEY, secret: true },
      { key: 'NEXT_PUBLIC_APP_URL', value: `https://${CUSTOM_DOMAIN}`, secret: false },
      { key: 'NEXT_PUBLIC_SITE_URL', value: `https://${CUSTOM_DOMAIN}`, secret: false },
      { key: 'N8N_MESSAGE_WEBHOOK_URL', value: process.env.N8N_MESSAGE_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/pulse-send-message', secret: false },
      { key: 'N8N_TELEGRAM_WEBHOOK_URL', value: process.env.N8N_TELEGRAM_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/foundary-telegram-alert', secret: false },
      { key: 'FRANKFURTER_API_URL', value: process.env.FRANKFURTER_API_URL || 'https://api.frankfurter.dev/v2', secret: false },
    ];

    const existingVarsRes = await sites.listVariables({ siteId: SITE_ID });
    const existingMap = new Map((existingVarsRes.variables || []).map((v) => [v.key, v]));

    for (const v of desiredVars) {
      const existing = existingMap.get(v.key);
      if (existing) {
        await sites.updateVariable({
          siteId: SITE_ID,
          variableId: existing.$id,
          key: v.key,
          value: v.value,
          secret: v.secret,
        });
        console.log(`  [updated] env ${v.key}`);
      } else {
        await sites.createVariable({
          siteId: SITE_ID,
          variableId: ID.unique(),
          key: v.key,
          value: v.value,
          secret: v.secret,
        });
        console.log(`  [created] env ${v.key}`);
      }
    }

    const rulesRes = await proxy.listRules();
    const hasCustomRule = (rulesRes.rules || []).some((r) => r.domain === CUSTOM_DOMAIN);
    if (!hasCustomRule) {
      try {
        const rule = await proxy.createSiteRule({ domain: CUSTOM_DOMAIN, siteId: SITE_ID });
        console.log(`  [created] proxy rule ${rule.domain} -> site ${SITE_ID} (status=${rule.status})`);
      } catch (err) {
        console.warn(`  [warn] proxy rule ${CUSTOM_DOMAIN}: ${err?.message || err}`);
      }
    } else {
      console.log(`  [exists] proxy rule ${CUSTOM_DOMAIN}`);
    }

    const allRules = await proxy.listRules();
    const siteRules = (allRules.rules || []).filter((r) => r.deploymentResourceId === SITE_ID || r.domain === CUSTOM_DOMAIN);
    console.log('\n  Site Domains:');
    for (const r of siteRules) {
      console.log(`   - https://${r.domain} (status=${r.status}, trigger=${r.trigger})`);
    }
  }

  const tarPath = path.join(os.tmpdir(), `foundary-site-${Date.now()}.tar.gz`);
  console.log(`\n  Packaging clean source tarball -> ${tarPath}`);
  execFileSync(
    'tar',
    [
      '-czf',
      tarPath,
      '--exclude=node_modules',
      '--exclude=.next',
      '--exclude=.out',
      '--exclude=.git',
      '--exclude=.github',
      '--exclude=.env.local',
      '--exclude=.env',
      '.',
    ],
    { cwd: process.cwd(), stdio: 'inherit' }
  );
  const tarStat = fs.statSync(tarPath);
  console.log(`  Tarball ready (${(tarStat.size / 1024).toFixed(1)} KB). Uploading to Appwrite Sites...`);

  try {
    const dep = await sites.createDeployment({
      siteId: SITE_ID,
      code: InputFile.fromPath(tarPath, 'code.tar.gz'),
      activate: true,
      installCommand: 'npm install',
      buildCommand: 'npm run build',
      outputDirectory: './.next',
    });
    console.log(`  [created] deployment ${dep.$id} (status=${dep.status}). Waiting for remote build...`);

    const start = Date.now();
    let finalDep = dep;
    while (Date.now() - start < 480_000) {
      await sleep(5000);
      finalDep = await sites.getDeployment({ siteId: SITE_ID, deploymentId: dep.$id });
      console.log(`   ... deployment ${dep.$id}: status=${finalDep.status} (${Math.round((Date.now() - start) / 1000)}s)`);
      if (finalDep.status === 'ready' || finalDep.status === 'failed') break;
    }

    if (finalDep.status === 'ready') {
      console.log(`\nDEPLOYMENT READY! Deployment ID: ${finalDep.$id}`);
      console.log(`Build duration: ${finalDep.buildDuration}s`);
    } else {
      console.error(`\nDEPLOYMENT FAILED (status=${finalDep.status})`);
      if (finalDep.buildLogs) {
        console.error('--- BUILD LOGS (last 4000 chars) ---');
        console.error(String(finalDep.buildLogs).slice(-4000));
      }
      process.exit(1);
    }
  } finally {
    if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
  }
}

main().catch((err) => {
  console.error('\nSite deployment failed:', err);
  process.exit(1);
});
